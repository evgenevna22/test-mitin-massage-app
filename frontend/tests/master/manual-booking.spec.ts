import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import MasterManualBookingForm from '@/pages/master/ui/master-month-view/MasterManualBookingForm.vue';
import { MasterSlotsApi } from '@/pages/master/api/master-slots';
import { createSlot } from '../helpers/master';
import {
  createAppPlugins,
  createBackendError,
  findButton,
  isDisabled,
  settle,
} from '../helpers/mount';

const { notify } = vi.hoisted(() => ({ notify: vi.fn() }));

vi.mock('@/shared/api/use-notifications', () => ({
  useNotifications: () => ({ add: notify }),
}));

vi.mock('@/pages/master/api/master-slots', async () =>
  (await import('../helpers/master')).createMasterSlotsApiMock()
);

const api = {
  createSlots: vi.mocked(MasterSlotsApi.createSlots),
  deleteSlot: vi.mocked(MasterSlotsApi.deleteSlot),
  createManualBooking: vi.mocked(MasterSlotsApi.createManualBooking),
  getDetailedSlotsForMonth: vi.mocked(MasterSlotsApi.getDetailedSlotsForMonth),
  getCalendarOccupancyForMonth: vi.mocked(
    MasterSlotsApi.getCalendarOccupancyForMonth
  ),
};

const FREE_SLOT = createSlot({ id: '111_2027-03-12_18:00', time: '18:00' });

const mountManualBookingForm = async () => {
  const wrapper = mount(MasterManualBookingForm, {
    props: { visible: true, bookingSlot: FREE_SLOT },
    global: {
      plugins: createAppPlugins(),
      stubs: { teleport: true },
    },
  });
  await settle();
  return wrapper;
};

const fillClient = async (
  wrapper: Awaited<ReturnType<typeof mountManualBookingForm>>,
  userId: string
) => {
  await wrapper.find('#booking-user-id').setValue(userId);
  await wrapper.find('#booking-user-name').setValue('Anna');
  await wrapper.find('#booking-type').setValue('classic massage');
};

describe('admin: manual booking', () => {
  beforeEach(() => {
    api.createManualBooking.mockResolvedValue({ success: true });
  });

  it('books the chosen slot for a client entered by the master', async () => {
    const wrapper = await mountManualBookingForm();

    const date = wrapper.find('#booking-date');
    const time = wrapper.find('#booking-time');
    expect((date.element as HTMLInputElement).value).toBe('2027-03-12');
    expect((time.element as HTMLInputElement).value).toBe('18:00');
    expect(isDisabled(date)).toBe(true);
    expect(isDisabled(time)).toBe(true);

    await fillClient(wrapper, '123456');
    await wrapper.find('#booking-comment').setValue('Первый визит');
    await wrapper.find('form').trigger('submit');
    await settle();

    expect(api.createManualBooking).toHaveBeenCalledWith({
      date: '2027-03-12',
      time: '18:00',
      userId: 123456,
      userName: 'Anna',
      massageType: 'classic massage',
      comment: 'Первый визит',
    });
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success' })
    );
    expect(wrapper.emitted('saved')).toHaveLength(1);
  });

  it('sends no comment when the master leaves it empty', async () => {
    const wrapper = await mountManualBookingForm();

    await fillClient(wrapper, '123456');
    await wrapper.find('form').trigger('submit');
    await settle();

    expect(api.createManualBooking).toHaveBeenCalledWith(
      expect.objectContaining({ comment: undefined })
    );
  });

  it.each(['0', '-5', 'abc', '12.5'])(
    'rejects "%s" as a Telegram user ID without calling the API',
    async (userId) => {
      const wrapper = await mountManualBookingForm();

      await fillClient(wrapper, userId);
      await wrapper.find('form').trigger('submit');
      await settle();

      expect(wrapper.text()).toContain('Enter a valid Telegram user ID');
      expect(api.createManualBooking).not.toHaveBeenCalled();
      expect(wrapper.emitted('saved')).toBeUndefined();
    }
  );

  it('shows the backend reason when the slot was taken meanwhile', async () => {
    api.createManualBooking.mockRejectedValue(
      createBackendError(409, 'Slot is no longer available')
    );
    const wrapper = await mountManualBookingForm();

    await fillClient(wrapper, '123456');
    await wrapper.find('form').trigger('submit');
    await settle();

    expect(wrapper.text()).toContain('Slot is no longer available');
    expect(wrapper.emitted('saved')).toBeUndefined();
    expect(isDisabled(findButton(wrapper, 'Create'))).toBe(false);
  });

  it('closes without booking on Cancel', async () => {
    const wrapper = await mountManualBookingForm();

    await findButton(wrapper, 'Cancel').trigger('click');

    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(api.createManualBooking).not.toHaveBeenCalled();
  });
});
