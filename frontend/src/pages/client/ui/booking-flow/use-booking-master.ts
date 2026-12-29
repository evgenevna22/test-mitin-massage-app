import { ClientSlotsApi } from '../../api/client-slots';
import { useSlotsStore } from '../../model/slots-store';

/**
 * Makes sure a master is selected for the booking flow.
 * The home screen selects the first master; after a page reload the store is empty, so it is loaded again.
 */
export const useBookingMaster = () => {
  const slotsStore = useSlotsStore();

  const ensureBookingMaster = async (slotId = ''): Promise<string> => {
    // Slot ids are "<encoded masterId>_<date>_<time>"; a slot picked on the home screen
    // can belong to any master, so its own master wins over the default one.
    const slotMasterId = slotId ? decodeURIComponent(slotId.split('_')[0]) : '';

    if (slotMasterId && slotsStore.selectedMasterId !== slotMasterId) {
      slotsStore.selectMaster(slotMasterId);
    }

    if (slotsStore.selectedMasterId) {
      return slotsStore.selectedMasterId;
    }

    const [firstMaster] = await ClientSlotsApi.getMasters();

    if (firstMaster) {
      slotsStore.selectMaster(firstMaster.id);
    }

    return slotsStore.selectedMasterId;
  };

  return { ensureBookingMaster };
};
