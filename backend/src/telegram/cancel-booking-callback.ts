// The bot's "Cancel booking" button, without the bot itself, so it can be unit tested.
import type { CancelBookingFailureReason } from '../services/booking-rules';
import { botTexts } from './texts';

export const CANCEL_BOOKING_CALLBACK_PREFIX = 'cancel_booking:';

// Telegram rejects inline buttons whose callback_data is longer than 64 bytes.
export const MAX_CALLBACK_DATA_BYTES = 64;

export const buildCancelBookingCallbackData = (slotId: string) =>
  `${CANCEL_BOOKING_CALLBACK_PREFIX}${slotId}`;

/** The slot id from a cancel button's callback_data, or null for any other button. */
export const parseCancelBookingCallbackData = (
  data: string | undefined
): string | null => {
  if (!data?.startsWith(CANCEL_BOOKING_CALLBACK_PREFIX)) {
    return null;
  }

  const slotId = data.slice(CANCEL_BOOKING_CALLBACK_PREFIX.length);
  return slotId || null;
};

/** The toast a client sees when the booking can't be cancelled from the bot. */
export const getCancelFailureText = (reason: CancelBookingFailureReason) => {
  switch (reason) {
    case 'not_found':
    case 'already_free':
      return botTexts.cancelAlreadyFree;
    case 'forbidden':
      return botTexts.cancelForbidden;
    case 'already_started':
      return botTexts.cancelAlreadyStarted;
  }
};
