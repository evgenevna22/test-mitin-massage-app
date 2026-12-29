import { z } from 'zod';
import { MIN_SLOT_DURATION_IN_MINS } from '../consts';
import { getMinutesFromTime } from '../helpers';

export const TimeScheme = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
export const DateScheme = z
  .string()
  .regex(/^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/)
  .refine((value) => {
    const date = new Date(`${value}T00:00:00.000Z`);
    return (
      !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
    );
  });

export type SlotStatus = 'free' | 'booked';

// Firestore Slot model
export const SlotSchema = z.object({
  id: z.string(), // ID: masterId_date_time
  masterId: z.string().min(1), // Telegram master ID
  date: DateScheme, // "YYYY-MM-DD"
  time: TimeScheme, // "HH:mm"
  status: z.enum(['free', 'booked']),
  isConfirmed: z.boolean().default(false),
  comment: z.string().max(500).nullable().optional(),
  massageType: z.string().default(''),
  is90MinuteMassage: z.boolean().default(false),
  userId: z.number().nullable(), // Telegram client ID
  userName: z.string().nullable(), // Telegram client username
  userNickname: z.string().nullable(), // Telegram client nickname
  // ISO time when the 24-hour reminder was sent (or marked as not needed); null until then
  reminderSentAt: z.string().nullable().optional(),
});

export const BookSlotSchema = z.object({
  massageType: z.string().trim().min(1).max(100),
  comment: z.string().trim().max(500).optional(),
  is90MinuteMassage: z.boolean().default(false),
});

export const CreateDateSlotSchema = z.array(DateScheme).min(1);

export const CreateTimeSlotSchema = z
  .object({
    start: TimeScheme,
    end: TimeScheme,
  })
  .refine(({ start, end }) => start < end, {
    path: ['end'],
    message: 'End time must be later than start time',
  })
  .refine(
    ({ start, end }) => {
      return (
        getMinutesFromTime(end) - getMinutesFromTime(start) >=
        MIN_SLOT_DURATION_IN_MINS
      );
    },
    {
      path: ['end'],
      message: `Time range must be at least ${MIN_SLOT_DURATION_IN_MINS} minutes`,
    }
  );

export const SlotPayloadSchema = z.object({
  dates: CreateDateSlotSchema,
  time: CreateTimeSlotSchema,
});

export const ReschedulePayloadSchema = z.object({
  sourceSlotId: z.string().min(1),
  targetSlotId: z.string().min(1),
  comment: z.string().max(500),
});

export const ManualBookingPayloadSchema = z.object({
  date: DateScheme,
  time: TimeScheme,
  userId: z.number().int().positive(),
  userName: z.string().trim().max(500),
  massageType: z.string().trim().min(1).max(100),
  comment: z.string().trim().max(500).optional(),
});
