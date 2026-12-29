import { db } from '../firebase';
import { getHourInMs, getStudioDateTime, getStudioSlotStart } from '../helpers';
import { SlotSchema } from '../schemas';
import { TelegramService } from '../telegram/service';
import { botTexts } from '../telegram/texts';
import { BOOKING_REMINDER_LEAD_TIME_IN_HOURS } from '../consts';
import type { Slot } from '../types';

const REMINDER_LEAD_TIME_IN_MS = getHourInMs(
  BOOKING_REMINDER_LEAD_TIME_IN_HOURS
);

const isWithinReminderWindow = (
  slot: Pick<Slot, 'date' | 'time'>,
  now: Date
) => {
  const timeUntilStart =
    getStudioSlotStart(slot.date, slot.time).getTime() - now.getTime();

  return timeUntilStart > 0 && timeUntilStart <= REMINDER_LEAD_TIME_IN_MS;
};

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

export type ReminderRunResult = {
  checked: number;
  sent: number;
  failed: number;
};

/**
 * Sends a reminder for every booking that starts within the next 24 hours and has not been reminded yet.
 * Safe to call as often as needed: each slot is claimed in a transaction before its message is sent,
 * so overlapping runs never remind the same booking twice.
 */
export const sendDueBookingReminders = async (
  now = new Date()
): Promise<ReminderRunResult> => {
  const fromDate = getStudioDateTime(now).date;
  const toDate = getStudioDateTime(
    new Date(now.getTime() + REMINDER_LEAD_TIME_IN_MS)
  ).date;

  // A date-only range uses Firestore's automatic single-field index; status is filtered here.
  const snapshot = await db
    .collection('slots')
    .where('date', '>=', fromDate)
    .where('date', '<=', toDate)
    .get();

  const dueSlots = snapshot.docs
    .map((document) =>
      SlotSchema.parse({ id: document.id, ...document.data() })
    )
    .filter(
      (slot) =>
        slot.status === 'booked' &&
        slot.userId !== null &&
        !slot.reminderSentAt &&
        isWithinReminderWindow(slot, now)
    );

  const result: ReminderRunResult = {
    checked: dueSlots.length,
    sent: 0,
    failed: 0,
  };

  for (const dueSlot of dueSlots) {
    const slotReference = db.collection('slots').doc(dueSlot.id);

    const claimedSlot = await db.runTransaction(async (transaction) => {
      const document = await transaction.get(slotReference);
      if (!document.exists) {
        return null;
      }

      const slot = SlotSchema.parse({ id: document.id, ...document.data() });
      if (
        slot.status !== 'booked' ||
        slot.userId === null ||
        slot.reminderSentAt ||
        !isWithinReminderWindow(slot, now)
      ) {
        return null;
      }

      transaction.update(slotReference, { reminderSentAt: now.toISOString() });
      return slot;
    });

    if (!claimedSlot || claimedSlot.userId === null) {
      continue;
    }

    try {
      await TelegramService.sendClientBookingNotification(
        claimedSlot.userId,
        claimedSlot.id,
        botTexts.clientReminder(claimedSlot.date, claimedSlot.time)
      );
      result.sent += 1;
    } catch (error) {
      // The slot stays marked, so a client who blocked the bot is not retried every run.
      console.error(
        `Failed to send reminder for slot ${claimedSlot.id}:`,
        error
      );
      result.failed += 1;
    }
  }

  return result;
};
