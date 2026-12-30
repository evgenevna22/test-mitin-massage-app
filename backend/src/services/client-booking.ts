import { db } from '../firebase';
import { SlotSchema } from '../schemas';
import type { Slot } from '../types';
import {
  getCancelBookingFailure,
  type CancelBookingFailure,
  type CancelBookingFailureReason,
} from './booking-rules';

export type { CancelBookingFailureReason };

export type CancelBookingResult =
  | ({ success: false } & CancelBookingFailure)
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

    const failure = getCancelBookingFailure(slot, clientId);

    if (failure) {
      return { success: false, ...failure };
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
