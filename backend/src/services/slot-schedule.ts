// Slot schedule rules without Firestore, so they can be unit tested.
import { MIN_SLOT_GAP_IN_MINS } from '../consts';
import { getHourInMs, getMinInMs, getMinutesFromTime } from '../helpers/time';
import type { DateSlot, SlotPayload, TimeSlot } from '../types';

export type SlotConflict = {
  date: string;
  candidate: string;
  conflictingTime: string;
};

/** The first requested time that is closer than 90 minutes to another slot on that date. */
export const findSlotSpacingConflict = (
  date: string,
  existingTimes: Set<string>,
  candidateTimes: Set<string>
): SlotConflict | null => {
  const allTimes = new Set([...existingTimes, ...candidateTimes]);

  for (const candidate of candidateTimes) {
    if (existingTimes.has(candidate)) {
      continue;
    }

    const candidateMinutes = getMinutesFromTime(candidate);
    for (const existingTime of allTimes) {
      if (existingTime === candidate) {
        continue;
      }

      const gap = Math.abs(candidateMinutes - getMinutesFromTime(existingTime));
      if (gap < MIN_SLOT_GAP_IN_MINS) {
        return {
          date,
          candidate,
          conflictingTime: existingTime,
        };
      }
    }
  }

  return null;
};

/** Slot start times from `start` until `end`: one hour of massage plus a 30-minute break. */
export const createTimeSlots = (
  date: DateSlot,
  timeRange: SlotPayload['time']
): TimeSlot[] => {
  const DEFAULT_DURATION_IN_HOUR = 1;
  const DEFAULT_GAP_IN_MINS = 30;

  const DEFAULT_DURATION_IN_MS = getHourInMs(DEFAULT_DURATION_IN_HOUR);
  const DEFAULT_GAP_IN_MS = getMinInMs(DEFAULT_GAP_IN_MINS);

  const [year, month, day] = date.split('-');
  const [startHour, startMin] = timeRange.start.split(':').map(Number);
  const [endHour, endMin] = timeRange.end.split(':').map(Number);

  const dateSlot = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    startHour,
    startMin
  );

  const timeSlots: TimeSlot[] = [timeRange.start];

  for (
    let slot = { hour: startHour, min: startMin };
    slot.hour < endHour || (slot.hour === endHour && slot.min <= endMin);
  ) {
    const nextSlotTime =
      dateSlot.getTime() + DEFAULT_DURATION_IN_MS + DEFAULT_GAP_IN_MS;

    dateSlot.setTime(nextSlotTime);
    slot = {
      hour: dateSlot.getHours(),
      min: dateSlot.getMinutes(),
    };

    // Compare minutes too (start 10:15, end 19:00 gives 19:15 next),
    // and stop at midnight instead of adding slots after 00:00.
    if (
      dateSlot.getDate() !== Number(day) ||
      slot.hour * 60 + slot.min > endHour * 60 + endMin
    ) {
      break;
    }

    timeSlots.push(
      `${slot.hour.toString().padStart(2, '0')}:${slot.min.toString().padStart(2, '0')}`
    );
  }

  return timeSlots;
};
