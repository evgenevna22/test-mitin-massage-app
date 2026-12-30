import { describe, expect, it, vi } from 'vitest';
import { ref } from 'vue';
import { useExistingSlotActions } from '@/pages/master/ui/master-month-view/model/use-existing-slot-actions';
import type { CalendarView } from '@/pages/master/ui/master-month-view/model/types';
import { createSlot } from '../helpers/master';

const setup = () => {
  const calendarView = ref<CalendarView>('default');
  const selectedDates = ref<Date[]>([]);
  const loadMonthData = vi.fn().mockResolvedValue(undefined);

  return {
    calendarView,
    selectedDates,
    loadMonthData,
    actions: useExistingSlotActions({
      calendarView,
      selectedDates,
      loadMonthData,
    }),
  };
};

describe('admin: month view after slot changes', () => {
  it('reloads the month and keeps the day open after a slot is deleted', async () => {
    const { actions, loadMonthData, selectedDates } = setup();
    const slot = createSlot({ date: '2027-04-05' });

    actions.deleteSlot(slot);
    expect(actions.slotToDelete.value).toEqual(slot);

    await actions.handleDeletedSlot();

    expect(actions.slotToDelete.value).toBeUndefined();
    expect(loadMonthData).toHaveBeenCalledWith(2027, '04');
    expect(selectedDates.value.map((date) => date.toDateString())).toEqual([
      new Date(2027, 3, 5).toDateString(),
    ]);
  });

  it('does not reload anything when the deletion dialog is closed', () => {
    const { actions, loadMonthData } = setup();

    actions.deleteSlot(createSlot());
    actions.closeDeleteDialog();

    expect(actions.slotToDelete.value).toBeUndefined();
    expect(loadMonthData).not.toHaveBeenCalled();
  });

  it('only lets a booking move to a free slot', () => {
    const { actions, calendarView } = setup();
    const booked = createSlot({ id: 'source', status: 'booked', userId: 42 });

    actions.editSlot(booked);
    expect(calendarView.value).toBe('editing');

    actions.selectTarget(createSlot({ id: 'busy', status: 'booked' }));
    expect(actions.targetSlot.value).toBeUndefined();

    const free = createSlot({ id: 'free', time: '18:00' });
    actions.selectTarget(free);
    expect(actions.targetSlot.value).toEqual(free);
  });

  it('reloads the target month and leaves editing after a booking is moved', async () => {
    const { actions, loadMonthData, calendarView } = setup();

    actions.editSlot(
      createSlot({ id: 'source', status: 'booked', userId: 42 })
    );
    actions.selectTarget(createSlot({ id: 'target', date: '2027-05-20' }));
    await actions.handleSlotSaved();

    expect(loadMonthData).toHaveBeenCalledWith(2027, '05');
    expect(calendarView.value).toBe('default');
    expect(actions.sourceSlot.value).toBeUndefined();
    expect(actions.targetSlot.value).toBeUndefined();
  });
});
