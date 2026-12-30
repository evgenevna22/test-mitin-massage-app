import type { DocumentReference } from 'firebase-admin/firestore';
import { db } from '../firebase';
import { buildSlotId } from '../helpers';
import type { DateSlot, Slot, SlotPayload } from '../types';
import {
  createTimeSlots,
  findSlotSpacingConflict,
  type SlotConflict,
} from './slot-schedule';

export type { SlotConflict };

type SlotWrite = {
  ref: DocumentReference;
  data: Omit<Slot, 'id'>;
};

// Generates the complete, deduplicated set of slot documents for a request.
export const buildSlotWrites = (
  masterId: string,
  dates: DateSlot[],
  timeRange: SlotPayload['time']
): SlotWrite[] => {
  const slotWritesById = new Map<string, SlotWrite>();

  for (const date of dates) {
    for (const time of createTimeSlots(date, timeRange)) {
      const ref = db.collection('slots').doc(buildSlotId(masterId, date, time));

      if (!slotWritesById.has(ref.id)) {
        slotWritesById.set(ref.id, {
          ref,
          data: {
            masterId,
            date,
            time,
            status: 'free',
            isConfirmed: false,
            massageType: '',
            is90MinuteMassage: false,
            userId: null,
            userName: null,
            userNickname: null,
          },
        });
      }
    }
  }

  return [...slotWritesById.values()];
};

// Checks requested slots against the current schedule and creates missing documents atomically.
export const saveSlotWrites = async (
  masterId: string,
  slotWrites: SlotWrite[]
): Promise<SlotConflict | null> => {
  return db.runTransaction(async (transaction) => {
    const datesToCheck = [...new Set(slotWrites.map(({ data }) => data.date))];
    const dateSnapshots = await Promise.all(
      datesToCheck.map((date) =>
        transaction.get(
          db
            .collection('slots')
            .where('masterId', '==', masterId)
            .where('date', '==', date)
        )
      )
    );
    const existingTimesByDate = new Map<string, Set<string>>();
    const existingSlotIds = new Set<string>();

    dateSnapshots.forEach((snapshot, index) => {
      existingTimesByDate.set(
        datesToCheck[index],
        new Set(snapshot.docs.map((document) => String(document.get('time'))))
      );
      snapshot.docs.forEach((document) => {
        existingSlotIds.add(document.id);
      });
    });

    const candidateTimesByDate = new Map<string, Set<string>>();
    slotWrites.forEach(({ data }) => {
      const candidateTimes = candidateTimesByDate.get(data.date) ?? new Set();
      candidateTimes.add(data.time);
      candidateTimesByDate.set(data.date, candidateTimes);
    });

    for (const [date, candidateTimes] of candidateTimesByDate) {
      const conflict = findSlotSpacingConflict(
        date,
        existingTimesByDate.get(date) ?? new Set(),
        candidateTimes
      );

      if (conflict) {
        return conflict;
      }
    }

    slotWrites.forEach(({ ref, data }) => {
      if (!existingSlotIds.has(ref.id)) {
        transaction.create(ref, data);
      }
    });

    return null;
  });
};
