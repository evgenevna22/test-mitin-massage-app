import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientSlotsApi } from '@/pages/client/api/client-slots';
import type { ClientSlotDTO } from '@/pages/client/model/slot';
import {
  mountBookingApp,
  readBookingForm,
  seedBookingForm,
} from '../helpers/booking-app';
import { findButton, isDisabled, settle } from '../helpers/mount';

type BookingWrapper = Awaited<ReturnType<typeof mountBookingApp>>['wrapper'];

const slotTimes = (wrapper: BookingWrapper) =>
  wrapper.findAll('.slots__time').map((button) => button.text());

const { notify } = vi.hoisted(() => ({ notify: vi.fn() }));

vi.mock('@/shared/api/use-notifications', () => ({
  useNotifications: () => ({ add: notify }),
}));

vi.mock('@/pages/client/api/client-slots', () => ({
  ClientSlotsApi: {
    getMasters: vi.fn(),
    getAppointments: vi.fn(),
    bookSlot: vi.fn(),
  },
}));

const api = {
  getMasters: vi.mocked(ClientSlotsApi.getMasters),
  getAppointments: vi.mocked(ClientSlotsApi.getAppointments),
  bookSlot: vi.mocked(ClientSlotsApi.bookSlot),
};

const MASTER_ID = '111';
const slot = (
  date: string,
  time: string,
  masterId = MASTER_ID
): ClientSlotDTO => ({
  id: `${masterId}_${date}_${time}`,
  date,
  time,
  status: 'free',
});

const MARCH_SLOTS: ClientSlotDTO[] = [
  slot('2027-03-10', '08:00'), // already passed at 09:00 on March 10
  slot('2027-03-12', '20:30'),
  slot('2027-03-12', '10:00'),
  slot('2027-03-15', '12:00'),
];

describe('booking flow', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 2, 10, 9, 0));

    api.getMasters.mockResolvedValue([{ id: MASTER_ID, name: 'Master 1' }]);
    api.getAppointments.mockResolvedValue(MARCH_SLOTS);
    api.bookSlot.mockResolvedValue(undefined);
  });

  it('books a 90-minute massage through all four steps', async () => {
    const { wrapper, router } = await mountBookingApp('/client/booking');

    // Step 1: massage type.
    expect(router.currentRoute.value.name).toBe('ClientBookingMassageType');
    expect(isDisabled(findButton(wrapper, 'Дальше'))).toBe(true);

    await wrapper.find('input[value="classic massage"]').setValue();
    expect(isDisabled(findButton(wrapper, 'Дальше'))).toBe(false);

    await findButton(wrapper, 'Дальше').trigger('click');
    await settle();

    // Step 2: date and time. The first free day is opened, past slots are hidden.
    expect(router.currentRoute.value.name).toBe('ClientBookingSchedule');
    expect(api.getAppointments).toHaveBeenCalledWith(MASTER_ID, 2027, '03');
    expect(slotTimes(wrapper)).toEqual(['10:00', '20:30']);
    expect(isDisabled(findButton(wrapper, '10'))).toBe(true);
    expect(isDisabled(findButton(wrapper, 'Дальше'))).toBe(true);

    const extension = wrapper.find('input[type="checkbox"]');

    await findButton(wrapper, '10:00').trigger('click');
    expect(isDisabled(extension)).toBe(true);

    await findButton(wrapper, '20:30').trigger('click');
    expect(isDisabled(extension)).toBe(false);
    await extension.setValue(true);

    await findButton(wrapper, 'Дальше').trigger('click');
    await settle();

    // Step 3: review.
    expect(router.currentRoute.value.name).toBe('ClientBookingReview');
    expect(wrapper.text()).toContain('classic massage · 90 мин');
    expect(wrapper.text()).toContain('20:30');
    expect(wrapper.text()).toContain('Продлено до 90 минут');
    expect(
      (wrapper.find('#booking-telegram').element as HTMLInputElement).value
    ).toBe('@anna_client');

    await wrapper.find('#booking-comment').setValue('  Болит шея  ');
    await findButton(wrapper, 'Записаться').trigger('click');
    await settle();

    expect(api.bookSlot).toHaveBeenCalledTimes(1);
    expect(api.bookSlot).toHaveBeenCalledWith(`${MASTER_ID}_2027-03-12_20:30`, {
      massageType: 'classic massage',
      comment: 'Болит шея',
      is90MinuteMassage: true,
    });

    // Step 4: success, the stored form is cleared.
    expect(router.currentRoute.value.name).toBe('ClientBookingSuccess');
    expect(wrapper.text()).toContain('Ты записан');
    expect(wrapper.text()).toContain('classic massage · 90 мин');
    expect(wrapper.text()).toContain('12 марта · 20:30');
    expect(readBookingForm()).toBeNull();
    expect(notify).not.toHaveBeenCalled();
  });

  it('adds the booking to the calendar through Telegram and goes home', async () => {
    const { wrapper, router } = await mountBookingApp('/client/booking');
    await router.replace({
      name: 'ClientBookingSuccess',
      state: {
        booking: {
          massageType: 'relax massage',
          date: '2027-03-12',
          time: '10:00',
          durationInMinutes: 60,
        },
      },
    });
    await settle();

    await findButton(wrapper, 'Добавить в календарь').trigger('click');

    const openLink = vi.mocked(window.Telegram.WebApp.openLink!);
    expect(openLink).toHaveBeenCalledTimes(1);

    const url = new URL(openLink.mock.calls[0][0]);
    expect(url.hostname).toBe('calendar.google.com');
    expect(url.searchParams.get('dates')).toBe(
      '20270312T100000/20270312T110000'
    );
    expect(url.searchParams.get('ctz')).toBe('Europe/Belgrade');
    expect(url.searchParams.get('text')).toBe('Mitin Massage: relax massage');

    await findButton(wrapper, 'На главную').trigger('click');
    await settle();
    expect(router.currentRoute.value.name).toBe('ClientHome');
  });

  it('books a regular slot without the 90-minute extension and without a comment', async () => {
    seedBookingForm({ massageType: '40 min. leg massage' });
    const { wrapper, router } = await mountBookingApp(
      '/client/booking/schedule'
    );

    await findButton(wrapper, '15').trigger('click');
    expect(slotTimes(wrapper)).toEqual(['12:00']);

    await findButton(wrapper, '12:00').trigger('click');
    await findButton(wrapper, 'Дальше').trigger('click');
    await settle();

    expect(wrapper.text()).toContain('40 min. leg massage · 40 мин');
    expect(wrapper.text()).not.toContain('Продлено до 90 минут');

    await findButton(wrapper, 'Записаться').trigger('click');
    await settle();

    expect(api.bookSlot).toHaveBeenCalledWith(`${MASTER_ID}_2027-03-15_12:00`, {
      massageType: '40 min. leg massage',
      is90MinuteMassage: false,
    });
    expect(router.currentRoute.value.name).toBe('ClientBookingSuccess');
  });

  it('opens the slot picked on the home screen with its own master', async () => {
    const otherMasterSlot = slot('2027-03-15', '12:00', '222');
    api.getAppointments.mockResolvedValue([otherMasterSlot]);
    seedBookingForm({
      massageType: 'classic massage',
      slotId: otherMasterSlot.id,
      date: otherMasterSlot.date,
      time: otherMasterSlot.time,
    });

    const { wrapper } = await mountBookingApp('/client/booking/schedule');

    expect(api.getMasters).not.toHaveBeenCalled();
    expect(api.getAppointments).toHaveBeenCalledWith('222', 2027, '03');
    expect(findButton(wrapper, '12:00').classes()).toContain(
      'slots__time--selected'
    );
    expect(isDisabled(findButton(wrapper, 'Дальше'))).toBe(false);
  });

  it('keeps the chosen massage when going back from the schedule', async () => {
    const { wrapper, router } = await mountBookingApp('/client/booking');

    await wrapper.find('input[value="relax massage"]').setValue();
    await findButton(wrapper, 'Дальше').trigger('click');
    await settle();

    await findButton(wrapper, 'Назад').trigger('click');
    await settle();

    expect(router.currentRoute.value.name).toBe('ClientBookingMassageType');
    expect(
      (wrapper.find('input[value="relax massage"]').element as HTMLInputElement)
        .checked
    ).toBe(true);
  });

  it('clears the form when the client closes the booking', async () => {
    seedBookingForm({ massageType: 'classic massage' });
    const { wrapper, router } = await mountBookingApp(
      '/client/booking/schedule'
    );

    await findButton(wrapper, 'Закрыть запись').trigger('click');
    await settle();

    expect(router.currentRoute.value.name).toBe('ClientHome');
    expect(readBookingForm()).toBeNull();
  });
});
