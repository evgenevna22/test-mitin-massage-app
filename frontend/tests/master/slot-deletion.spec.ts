import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import MasterSlotDeletionDialog from '@/pages/master/ui/master-month-view/master-slot-deletion-dialog/MasterSlotDeletionDialog.vue';
import { MasterSlotsApi } from '@/pages/master/api/master-slots';
import type { SlotDTO } from '@/pages/master/model/slot';
import { createSlot } from '../helpers/master';
import {
  createAppPlugins,
  createBackendError,
  findButton,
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

const BOOKED_SLOT = createSlot({
  status: 'booked',
  massageType: 'classic massage',
  userId: 42,
  userName: 'Anna',
  userNickname: 'anna_client',
});

const mountDeletionDialog = async (currentSlot: SlotDTO) => {
  const wrapper = mount(MasterSlotDeletionDialog, {
    props: { visible: true, currentSlot },
    global: {
      plugins: createAppPlugins(),
      // The dialog is teleported to <body> in the app; render it in place for the test.
      stubs: { teleport: true },
    },
  });
  await settle();
  return wrapper;
};

describe('admin: deleting a slot', () => {
  beforeEach(() => {
    api.deleteSlot.mockResolvedValue({ success: true });
  });

  it('asks to confirm and deletes a booked slot', async () => {
    const wrapper = await mountDeletionDialog(BOOKED_SLOT);

    expect(wrapper.text()).toContain(
      'Are you sure you want to delete this slot?'
    );
    expect(wrapper.text()).toContain('@anna_client');
    expect(wrapper.text()).toContain('2027-03-12 at 20:30');
    expect(api.deleteSlot).not.toHaveBeenCalled();

    await findButton(wrapper, 'Proceed').trigger('click');
    await settle();

    expect(api.deleteSlot).toHaveBeenCalledWith(BOOKED_SLOT.id);
    expect(notify).toHaveBeenCalledWith(
      expect.objectContaining({ severity: 'success' })
    );
    expect(wrapper.emitted('slot-deleted')).toHaveLength(1);
  });

  it('asks a different question for a free working slot', async () => {
    const wrapper = await mountDeletionDialog(createSlot());

    expect(wrapper.text()).toContain(
      'Are you sure you want to delete your working time?'
    );

    await findButton(wrapper, 'Proceed').trigger('click');
    await settle();

    expect(api.deleteSlot).toHaveBeenCalledWith('111_2027-03-12_20:30');
    expect(wrapper.emitted('slot-deleted')).toHaveLength(1);
  });

  it('keeps the slot when the master goes back', async () => {
    const wrapper = await mountDeletionDialog(BOOKED_SLOT);

    await findButton(wrapper, 'Back').trigger('click');

    expect(wrapper.emitted('back')).toHaveLength(1);
    expect(api.deleteSlot).not.toHaveBeenCalled();
  });

  it('shows the backend reason when the slot cannot be deleted', async () => {
    api.deleteSlot.mockRejectedValue(
      createBackendError(404, 'Slot is not defined')
    );
    const wrapper = await mountDeletionDialog(BOOKED_SLOT);

    await findButton(wrapper, 'Proceed').trigger('click');
    await settle();

    expect(wrapper.text()).toContain('Slot is not defined');
    expect(wrapper.emitted('slot-deleted')).toBeUndefined();
    expect(notify).not.toHaveBeenCalled();
  });
});
