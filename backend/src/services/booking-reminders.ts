import type { DocumentReference } from 'firebase-admin/firestore';
import { db } from '../firebase';
import { getMinInMs } from '../helpers';
import { SlotSchema } from '../schemas';
import { TelegramService } from '../telegram/service';
import { botTexts } from '../telegram/texts';
import { BOOKING_REMINDER_CHECK_INTERVAL_IN_MINS } from '../consts';
import {
  getReminderDateRange,
  isDueForReminder,
  isPermanentTelegramError,
} from './booking-reminder-rules';

export { getInitialReminderSentAt } from './booking-reminder-rules';

// Clears this run's claim after a temporary failure (network, rate limit, Telegram outage),
// unless the booking changed in the meantime, so the next run tries again.
const releaseReminderClaim = async (
  slotReference: DocumentReference,
  claimedAt: string
) =>
  db.runTransaction(async (transaction) => {
    const document = await transaction.get(slotReference);

    if (document.exists && document.get('reminderSentAt') === claimedAt) {
      transaction.update(slotReference, { reminderSentAt: null });
    }
  });

export type ReminderRunResult = {
  checked: number;
  sent: number;
  failed: number;
};

/**
 * Sends a reminder for every booking that starts within the next 24 hours and has not been reminded yet.
 * Each slot is claimed in a transaction before its message is sent,
 * so overlapping runs or several instances never remind the same booking twice.
 */
export const sendDueBookingReminders = async (
  now = new Date()
): Promise<ReminderRunResult> => {
  const { fromDate, toDate } = getReminderDateRange(now);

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
    .filter((slot) => isDueForReminder(slot, now));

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
      if (!isDueForReminder(slot, now)) {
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
      result.failed += 1;

      if (isPermanentTelegramError(error)) {
        // The client blocked the bot or the chat is gone: keep the mark so it isn't retried every run.
        console.error(
          `Reminder for slot ${claimedSlot.id} can't be delivered:`,
          error
        );
        continue;
      }

      console.error(
        `Failed to send reminder for slot ${claimedSlot.id}, will retry:`,
        error
      );
      await releaseReminderClaim(slotReference, now.toISOString()).catch(
        (releaseError) =>
          console.error(
            `Failed to release reminder claim for slot ${claimedSlot.id}:`,
            releaseError
          )
      );
    }
  }

  return result;
};

/**
 * Checks for due reminders inside the backend process every few minutes, with no external scheduler.
 * This needs an always-on server: while an instance sleeps, nothing is sent; reminders that are
 * still due go out on the first check after it wakes.
 */
export const startBookingReminderScheduler = () => {
  let isRunning = false;

  const runCheck = async () => {
    if (isRunning) {
      return;
    }

    isRunning = true;
    try {
      const result = await sendDueBookingReminders();
      if (result.checked > 0) {
        console.log('Booking reminders run:', result);
      }
    } catch (error) {
      console.error('Failed to send booking reminders:', error);
    } finally {
      isRunning = false;
    }
  };

  void runCheck();
  setInterval(() => {
    void runCheck();
  }, getMinInMs(BOOKING_REMINDER_CHECK_INTERVAL_IN_MINS));
};
