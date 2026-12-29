import { db } from '../firebase';
import { getStudioSlotStart } from '../helpers';
import { SlotSchema } from '../schemas';
import type { Slot } from '../types';

export type CancelBookingFailureReason =
  'not_found' | 'already_free' | 'forbidden' | 'already_started';

export type CancelBookingResult =
  | {
      success: false;
      status: 404 | 403 | 409;
      reason: CancelBookingFailureReason;
      message: string;
    }
  | {
      success: true;
      slot: Slot;
    };

// Cancels a client's booking after checking its owner in the same transaction.
// Used by both the Mini App (PATCH /slots/:id/cancel) and the bot's cancel button.
export const cancelClientBooking = async (
  slotId: string,
  clientId: number
): Promise<CancelBookingResult> => {
  const slotReference = db.collection('slots').doc(slotId);

  return db.runTransaction(async (transaction) => {
    const slotDocument = await transaction.get(slotReference);

    if (!slotDocument.exists) {
      return {
        success: false,
        status: 404,
        reason: 'not_found',
        message: 'Slot is not defined',
      };
    }

    const slot = SlotSchema.parse({
      id: slotDocument.id,
      ...slotDocument.data(),
    });

    if (slot.status === 'free') {
      return {
        success: false,
        status: 409,
        reason: 'already_free',
        message: 'Slot is already free',
      };
    }

    if (slot.userId !== clientId) {
      return {
        success: false,
        status: 403,
        reason: 'forbidden',
        message: "Cancelling someone else's appointment is forbidden",
      };
    }

    if (getStudioSlotStart(slot.date, slot.time).getTime() <= Date.now()) {
      return {
        success: false,
        status: 409,
        reason: 'already_started',
        message: 'The appointment has already started',
      };
    }

    transaction.update(slotReference, {
      status: 'free',
      isConfirmed: false,
      massageType: '',
      is90MinuteMassage: false,
      comment: null,
      userId: null,
      userName: null,
      userNickname: null,
      reminderSentAt: null,
    });

    return {
      success: true,
      slot,
    };
  });
};
