import { describe, expect, it } from 'vitest';
import {
  MAX_CALLBACK_DATA_BYTES,
  buildCancelBookingCallbackData,
  getCancelFailureText,
  parseCancelBookingCallbackData,
} from '../src/telegram/cancel-booking-callback';
import { buildSlotId } from '../src/helpers/slot-id';
import { botTexts } from '../src/telegram/texts';

const SLOT_ID = buildSlotId('1234567890', '2027-03-12', '20:30');

describe('the bot cancel button', () => {
  it('reads back the slot id it was built with', () => {
    expect(
      parseCancelBookingCallbackData(buildCancelBookingCallbackData(SLOT_ID))
    ).toBe(SLOT_ID);
  });

  it('fits into the 64 bytes Telegram allows', () => {
    const data = buildCancelBookingCallbackData(SLOT_ID);
    expect(Buffer.byteLength(data, 'utf8')).toBeLessThanOrEqual(
      MAX_CALLBACK_DATA_BYTES
    );
  });

  it('ignores other buttons and an empty slot id', () => {
    expect(parseCancelBookingCallbackData(undefined)).toBeNull();
    expect(parseCancelBookingCallbackData('')).toBeNull();
    expect(parseCancelBookingCallbackData('confirm:123')).toBeNull();
    expect(parseCancelBookingCallbackData('cancel_booking:')).toBeNull();
  });

  it('tells the client why the booking was not cancelled', () => {
    expect(getCancelFailureText('not_found')).toBe(botTexts.cancelAlreadyFree);
    expect(getCancelFailureText('already_free')).toBe(
      botTexts.cancelAlreadyFree
    );
    expect(getCancelFailureText('forbidden')).toBe(botTexts.cancelForbidden);
    expect(getCancelFailureText('already_started')).toBe(
      botTexts.cancelAlreadyStarted
    );
  });
});
