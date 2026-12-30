import { describe, expect, it } from 'vitest';
import {
  BookSlotSchema,
  DateScheme,
  ManualBookingPayloadSchema,
  SlotPayloadSchema,
  TimeScheme,
} from '../src/schemas';

describe('date and time formats', () => {
  it('accepts real calendar dates only', () => {
    expect(DateScheme.safeParse('2028-02-29').success).toBe(true);
    expect(DateScheme.safeParse('2027-02-29').success).toBe(false);
    expect(DateScheme.safeParse('2027-04-31').success).toBe(false);
    expect(DateScheme.safeParse('2027-3-12').success).toBe(false);
  });

  it('accepts 24-hour HH:mm times only', () => {
    expect(TimeScheme.safeParse('00:00').success).toBe(true);
    expect(TimeScheme.safeParse('23:59').success).toBe(true);
    expect(TimeScheme.safeParse('24:00').success).toBe(false);
    expect(TimeScheme.safeParse('9:30').success).toBe(false);
  });
});

describe('client booking request', () => {
  it('needs a massage type and trims the text', () => {
    expect(
      BookSlotSchema.parse({
        massageType: '  classic massage ',
        comment: ' hi ',
      })
    ).toEqual({
      massageType: 'classic massage',
      comment: 'hi',
      is90MinuteMassage: false,
    });
    expect(BookSlotSchema.safeParse({ massageType: '   ' }).success).toBe(
      false
    );
    expect(BookSlotSchema.safeParse({}).success).toBe(false);
  });

  it('limits the comment to 500 characters', () => {
    expect(
      BookSlotSchema.safeParse({
        massageType: 'relax',
        comment: 'a'.repeat(501),
      }).success
    ).toBe(false);
  });
});

describe('master working hours request', () => {
  const dates = ['2027-03-12'];

  it('accepts a range of at least one hour', () => {
    expect(
      SlotPayloadSchema.safeParse({
        dates,
        time: { start: '10:00', end: '11:00' },
      }).success
    ).toBe(true);
  });

  it('rejects an end before the start and a range shorter than an hour', () => {
    const backwards = SlotPayloadSchema.safeParse({
      dates,
      time: { start: '18:00', end: '10:00' },
    });
    expect(backwards.success).toBe(false);
    expect(backwards.error?.issues[0]?.message).toBe(
      'End time must be later than start time'
    );

    const tooShort = SlotPayloadSchema.safeParse({
      dates,
      time: { start: '10:00', end: '10:45' },
    });
    expect(tooShort.error?.issues[0]?.message).toBe(
      'Time range must be at least 60 minutes'
    );
  });

  it('needs at least one valid date', () => {
    const time = { start: '10:00', end: '18:00' };

    expect(SlotPayloadSchema.safeParse({ dates: [], time }).success).toBe(
      false
    );
    expect(
      SlotPayloadSchema.safeParse({ dates: ['2027-02-30'], time }).success
    ).toBe(false);
  });
});

describe('manual booking request', () => {
  const payload = {
    date: '2027-03-12',
    time: '18:00',
    userId: 123456,
    userName: 'Anna',
    massageType: 'classic massage',
  };

  it('accepts a booking with a positive Telegram user ID', () => {
    expect(ManualBookingPayloadSchema.safeParse(payload).success).toBe(true);
  });

  it.each([0, -1, 1.5])('rejects %s as a Telegram user ID', (userId) => {
    expect(
      ManualBookingPayloadSchema.safeParse({ ...payload, userId }).success
    ).toBe(false);
  });

  it('rejects a user ID sent as text', () => {
    expect(
      ManualBookingPayloadSchema.safeParse({ ...payload, userId: '123456' })
        .success
    ).toBe(false);
  });
});
