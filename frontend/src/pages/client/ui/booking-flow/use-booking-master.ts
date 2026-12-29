import { ClientSlotsApi } from '../../api/client-slots';
import { useSlotsStore } from '../../model/slots-store';

/**
 * Makes sure a master is selected for the booking flow.
 * The home screen selects the first master; after a page reload the store is empty, so it is loaded again.
 */
export const useBookingMaster = () => {
  const slotsStore = useSlotsStore();

  const ensureBookingMaster = async (): Promise<string> => {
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
