import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientSlotsApi } from '@/pages/client/api/client-slots';
import {
  mountBookingApp,
  readBookingForm,
  seedBookingForm,
} from '../helpers/booking-app';
import {
  createBackendError,
  findButton,
  isDisabled,
  settle,
} from '../helpers/mount';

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

const FILLED_FORM = {
  massageType: 'classic massage',
  slotId: '111_2027-03-12_10:00',
  date: '2027-03-12',
  time: '10:00',
};

describe('booking errors', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2027, 2, 10, 9, 0));

    api.getMasters.mockResolvedValue([{ id: '111', name: 'Master 1' }]);
    api.getAppointments.mockResolvedValue([]);
  });

  it('keeps the client on the review step when the slot was already taken', async () => {
    api.bookSlot.mockRejectedValue(
      createBackendError(409, 'Slot is already booked')
    );
    seedBookingForm(FILLED_FORM);

    const { wrapper, router } = await mountBookingApp('/client/booking/review');
    await findButton(wrapper, 'Записаться').trigger('click');
    await settle();

    expect(router.currentRoute.value.name).toBe('ClientBookingReview');
    expect(notify).toHaveBeenCalledWith({
      severity: 'error',
      summary: 'Не получилось записаться. Попробуй ещё раз.',
    });
    expect(readBookingForm()).toMatchObject(FILLED_FORM);
    expect(isDisabled(findButton(wrapper, 'Записаться'))).toBe(false);
  });

  it('keeps the form after a network error so the client can retry', async () => {
    api.bookSlot
      .mockRejectedValueOnce(new Error('Network Error'))
      .mockResolvedValueOnce(undefined);
    seedBookingForm(FILLED_FORM);

    const { wrapper, router } = await mountBookingApp('/client/booking/review');
    await findButton(wrapper, 'Записаться').trigger('click');
    await settle();

    expect(router.currentRoute.value.name).toBe('ClientBookingReview');
    expect(notify).toHaveBeenCalledTimes(1);

    await findButton(wrapper, 'Записаться').trigger('click');
    await settle();

    expect(api.bookSlot).toHaveBeenCalledTimes(2);
    expect(router.currentRoute.value.name).toBe('ClientBookingSuccess');
  });

  it('sends a booking only once when the button is pressed twice', async () => {
    let finishBooking = () => {};
    api.bookSlot.mockReturnValue(
      new Promise<undefined>((resolve) => {
        finishBooking = () => resolve(undefined);
      })
    );
    seedBookingForm(FILLED_FORM);

    const { wrapper } = await mountBookingApp('/client/booking/review');
    const button = findButton(wrapper, 'Записаться');
    await button.trigger('click');
    await button.trigger('click');

    expect(api.bookSlot).toHaveBeenCalledTimes(1);

    finishBooking();
    await settle();
  });

  it('shows that the month has no free slots and offers the next month', async () => {
    seedBookingForm({ massageType: 'classic massage' });

    const { wrapper } = await mountBookingApp('/client/booking/schedule');

    expect(wrapper.text()).toContain('В этом месяце свободных окон нет');
    expect(isDisabled(findButton(wrapper, 'Дальше'))).toBe(true);
    expect(isDisabled(findButton(wrapper, 'Предыдущий месяц'))).toBe(true);

    api.getAppointments.mockResolvedValue([
      {
        id: '111_2027-04-02_11:00',
        date: '2027-04-02',
        time: '11:00',
        status: 'free',
      },
    ]);
    await findButton(wrapper, 'Следующий месяц').trigger('click');
    await settle();

    expect(api.getAppointments).toHaveBeenLastCalledWith('111', 2027, '04');
    expect(slotTimes(wrapper)).toEqual(['11:00']);
  });

  it('hides booked slots that the API returns', async () => {
    api.getAppointments.mockResolvedValue([
      {
        id: '111_2027-03-12_10:00',
        date: '2027-03-12',
        time: '10:00',
        status: 'booked',
      },
    ]);
    seedBookingForm({ massageType: 'classic massage' });

    const { wrapper } = await mountBookingApp('/client/booking/schedule');

    expect(wrapper.text()).toContain('В этом месяце свободных окон нет');
    expect(wrapper.find('.slots__times').exists()).toBe(false);
  });

  it('shows a loading error when free slots cannot be loaded', async () => {
    api.getAppointments.mockRejectedValue(new Error('Network Error'));
    seedBookingForm({ massageType: 'classic massage' });

    const { wrapper } = await mountBookingApp('/client/booking/schedule');

    expect(wrapper.text()).toContain('Не получилось загрузить свободное время');
    expect(isDisabled(findButton(wrapper, 'Дальше'))).toBe(true);
  });

  it('shows a loading error when the masters cannot be loaded', async () => {
    api.getMasters.mockRejectedValue(new Error('Network Error'));
    seedBookingForm({ massageType: 'classic massage' });

    const { wrapper } = await mountBookingApp('/client/booking/schedule');

    expect(api.getAppointments).not.toHaveBeenCalled();
    expect(wrapper.text()).toContain('Не получилось загрузить свободное время');
  });

  it('sends a client without a massage type back to the first step', async () => {
    const { router } = await mountBookingApp('/client/booking/schedule');

    expect(router.currentRoute.value.name).toBe('ClientBookingMassageType');
    expect(api.getAppointments).not.toHaveBeenCalled();
  });

  it('sends a client without a slot from the review back to the schedule', async () => {
    seedBookingForm({ massageType: 'classic massage' });

    const { router } = await mountBookingApp('/client/booking/review');

    expect(router.currentRoute.value.name).toBe('ClientBookingSchedule');
    expect(api.bookSlot).not.toHaveBeenCalled();
  });

  it('starts over when the stored form is broken', async () => {
    sessionStorage.setItem('mitin-massage.booking-form', '{not json');

    const { wrapper, router } = await mountBookingApp('/client/booking/review');

    expect(router.currentRoute.value.name).toBe('ClientBookingMassageType');
    expect(isDisabled(findButton(wrapper, 'Дальше'))).toBe(true);
  });
});
