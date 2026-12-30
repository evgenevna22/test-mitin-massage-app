import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import MasterSlotBuilder from '@/pages/master/ui/master-month-view/master-slot-builder/MasterSlotBuilder.vue';
import { MasterSlotsApi } from '@/pages/master/api/master-slots';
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

const SELECTED_DATES = [new Date(2027, 2, 12), new Date(2027, 2, 13)];

const mountSlotBuilder = (selectedDates: Date[] = SELECTED_DATES) =>
  mount(MasterSlotBuilder, {
    props: { selectedDates },
    global: { plugins: createAppPlugins() },
  });

const setWorkingHours = async (
  wrapper: ReturnType<typeof mountSlotBuilder>,
  start: string,
  end: string
) => {
  await wrapper.find('#start').setValue(start);
  await wrapper.find('#end').setValue(end);
};

describe('admin: creating working slots', () => {
  beforeEach(() => {
    api.createSlots.mockResolvedValue(undefined);
    api.getDetailedSlotsForMonth.mockResolvedValue([]);
    api.getCalendarOccupancyForMonth.mockResolvedValue({
      workingDates: [],
      bookedDates: [],
      datesWithFreeSlots: [],
    });
  });

  it('saves working hours for every selected date', async () => {
    const wrapper = mountSlotBuilder();

    expect(wrapper.text()).toContain('2027-03-12');
    expect(wrapper.text()).toContain('2027-03-13');
    expect(isDisabled(findButton(wrapper, 'Save'))).toBe(true);

    await setWorkingHours(wrapper, '10:00', '18:00');
    expect(isDisabled(findButton(wrapper, 'Save'))).toBe(false);

    await wrapper.find('form').trigger('submit');
    await settle();

    expect(api.createSlots).toHaveBeenCalledTimes(1);
    expect(api.createSlots).toHaveBeenCalledWith({
      dates: ['2027-03-12', '2027-03-13'],
      time: { start: '10:00', end: '18:00' },
    });
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success' })
    );
    expect(wrapper.emitted('created')).toHaveLength(1);
  });

  it('does not let the master save an end time before the start time', async () => {
    const wrapper = mountSlotBuilder();

    await setWorkingHours(wrapper, '18:00', '10:00');

    expect(wrapper.text()).toContain(
      'the start time must be earlier than end time'
    );
    expect(isDisabled(findButton(wrapper, 'Save'))).toBe(true);

    await wrapper.find('form').trigger('submit');
    await settle();
    expect(api.createSlots).not.toHaveBeenCalled();
  });

  it('does not save without selected dates', async () => {
    const wrapper = mountSlotBuilder([]);

    await setWorkingHours(wrapper, '10:00', '18:00');

    expect(isDisabled(findButton(wrapper, 'Save'))).toBe(true);
    await wrapper.find('form').trigger('submit');
    await settle();
    expect(api.createSlots).not.toHaveBeenCalled();
  });

  it('shows the backend reason when the slots overlap existing ones', async () => {
    const reason =
      'Slot at 10:00 on 2027-03-12 is too close to 10:30. Slots must be at least 90 minutes apart.';
    api.createSlots.mockRejectedValue(createBackendError(409, reason));
    const wrapper = mountSlotBuilder();

    await setWorkingHours(wrapper, '10:00', '18:00');
    await wrapper.find('form').trigger('submit');
    await settle();

    expect(wrapper.text()).toContain(reason);
    expect(wrapper.emitted('created')).toBeUndefined();
    expect(isDisabled(findButton(wrapper, 'Save'))).toBe(false);
  });

  it('returns to the calendar without saving', async () => {
    const wrapper = mountSlotBuilder();

    await findButton(wrapper, 'Return').trigger('click');

    expect(wrapper.emitted('return')).toHaveLength(1);
    expect(api.createSlots).not.toHaveBeenCalled();
  });
});
