// Booking rules without Firestore or Telegram, so they can be unit tested.
import { NINETY_MINUTE_SLOT_TIME } from '../consts';
import { getStudioSlotStart } from '../helpers/dates';
import type { Slot } from '../types';

export type BookingFailure = {
  status: 400 | 409;
  message: string;
};

/** Why a client can't book this slot, or null when the booking is allowed. */
export const getBookingFailure = (
  slot: Pick<Slot, 'status' | 'time'>,
  is90MinuteMassage: boolean
): BookingFailure | null => {
  if (slot.status !== 'free') {
    return { status: 409, message: 'Slot is already booked' };
  }

  if (is90MinuteMassage && slot.time !== NINETY_MINUTE_SLOT_TIME) {
    return {
      status: 400,
      message: `90-minute massages are available only at ${NINETY_MINUTE_SLOT_TIME}`,
    };
  }

  return null;
};

export type CancelBookingFailureReason =
  | 'not_found'
  | 'already_free'
  | 'forbidden'
  | 'already_started';

export type CancelBookingFailure = {
  status: 404 | 403 | 409;
  reason: CancelBookingFailureReason;
  message: string;
};

/** Why a client can't cancel this booking, or null when the cancellation is allowed. */
export const getCancelBookingFailure = (
  slot: Pick<Slot, 'status' | 'userId' | 'date' | 'time'>,
  clientId: number,
  now = new Date()
): CancelBookingFailure | null => {
  if (slot.status === 'free') {
    return {
      status: 409,
      reason: 'already_free',
      message: 'Slot is already free',
    };
  }

  if (slot.userId !== clientId) {
    return {
      status: 403,
      reason: 'forbidden',
      message: "Cancelling someone else's appointment is forbidden",
    };
  }

  if (getStudioSlotStart(slot.date, slot.time).getTime() <= now.getTime()) {
    return {
      status: 409,
      reason: 'already_started',
      message: 'The appointment has already started',
    };
  }

  return null;
};
