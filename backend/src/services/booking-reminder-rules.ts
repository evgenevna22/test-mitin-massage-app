// Reminder rules without Firestore or Telegram, so they can be unit tested.
import { BOOKING_REMINDER_LEAD_TIME_IN_HOURS } from '../consts';
import { getStudioDateTime, getStudioSlotStart } from '../helpers/dates';
import { getHourInMs } from '../helpers/time';
import type { Slot } from '../types';

export const REMINDER_LEAD_TIME_IN_MS = getHourInMs(
  BOOKING_REMINDER_LEAD_TIME_IN_HOURS
);

/** True when the slot starts in the future, at most 24 hours from now. */
export const isWithinReminderWindow = (
  slot: Pick<Slot, 'date' | 'time'>,
  now: Date
) => {
  const timeUntilStart =
    getStudioSlotStart(slot.date, slot.time).getTime() - now.getTime();

  return timeUntilStart > 0 && timeUntilStart <= REMINDER_LEAD_TIME_IN_MS;
};

/** A booked slot with a client that starts within 24 hours and hasn't been reminded yet. */
export const isDueForReminder = (
  slot: Pick<Slot, 'status' | 'userId' | 'reminderSentAt' | 'date' | 'time'>,
  now: Date
) =>
  slot.status === 'booked' &&
  slot.userId !== null &&
  !slot.reminderSentAt &&
  isWithinReminderWindow(slot, now);

/** Studio-local dates to query: from today to the date 24 hours ahead. */
export const getReminderDateRange = (now: Date) => ({
  fromDate: getStudioDateTime(now).date,
  toDate: getStudioDateTime(new Date(now.getTime() + REMINDER_LEAD_TIME_IN_MS))
    .date,
});

/**
 * Value for `reminderSentAt` when a booking is created or moved.
 * A booking made less than 24 hours ahead already got its confirmation,
 * so it is marked as reminded right away instead of getting a second message minutes later.
 */
export const getInitialReminderSentAt = (
  date: string,
  time: string,
  now = new Date()
) => (isWithinReminderWindow({ date, time }, now) ? now.toISOString() : null);

// Telegram answers 400 (chat not found) or 403 (bot blocked) for chats that will never accept the message.
export const isPermanentTelegramError = (error: unknown) => {
  const statusCode = (
    error as { response?: { statusCode?: number } } | undefined
  )?.response?.statusCode;

  return statusCode === 400 || statusCode === 403;
};
