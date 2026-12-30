import { describe, expect, it } from 'vitest';
import {
  getInitialReminderSentAt,
  getReminderDateRange,
  isDueForReminder,
  isPermanentTelegramError,
  isWithinReminderWindow,
} from '../src/services/booking-reminder-rules';

// 12:00 in Belgrade on 2027-03-12 (UTC+1).
const NOW = new Date('2027-03-12T11:00:00Z');

const booking = (date: string, time: string) => ({
  status: 'booked' as const,
  userId: 42,
  reminderSentAt: null,
  date,
  time,
});

describe('which bookings get a 24-hour reminder', () => {
  it('reminds about a booking that starts within the next 24 hours', () => {
    expect(isDueForReminder(booking('2027-03-12', '18:00'), NOW)).toBe(true);
    expect(isDueForReminder(booking('2027-03-13', '11:30'), NOW)).toBe(true);
  });

  it('reminds exactly 24 hours ahead but not a minute earlier', () => {
    expect(isDueForReminder(booking('2027-03-13', '12:00'), NOW)).toBe(true);
    expect(isDueForReminder(booking('2027-03-13', '12:01'), NOW)).toBe(false);
  });

  it('does not remind about a booking that has already started', () => {
    expect(isDueForReminder(booking('2027-03-12', '12:00'), NOW)).toBe(false);
    expect(isDueForReminder(booking('2027-03-12', '09:00'), NOW)).toBe(false);
  });

  it('does not remind twice', () => {
    expect(
      isDueForReminder(
        {
          ...booking('2027-03-12', '18:00'),
          reminderSentAt: '2027-03-11T18:00:00.000Z',
        },
        NOW
      )
    ).toBe(false);
  });

  it('skips free slots and slots without a client', () => {
    expect(
      isDueForReminder(
        { ...booking('2027-03-12', '18:00'), status: 'free' },
        NOW
      )
    ).toBe(false);
    expect(
      isDueForReminder({ ...booking('2027-03-12', '18:00'), userId: null }, NOW)
    ).toBe(false);
  });

  it('counts the window in studio time across the switch to summer time', () => {
    // 12:00 in Belgrade on 2027-03-27 (UTC+1); clocks go forward that night.
    const beforeSwitch = new Date('2027-03-27T11:00:00Z');

    // Only 23 hours pass until 12:00 on March 28, so it is due.
    expect(
      isWithinReminderWindow(
        { date: '2027-03-28', time: '12:00' },
        beforeSwitch
      )
    ).toBe(true);
    // 13:00 on March 28 is exactly 24 hours later.
    expect(
      isWithinReminderWindow(
        { date: '2027-03-28', time: '13:00' },
        beforeSwitch
      )
    ).toBe(true);
    expect(
      isWithinReminderWindow(
        { date: '2027-03-28', time: '13:01' },
        beforeSwitch
      )
    ).toBe(false);
  });
});

describe('reminder query range', () => {
  it('covers today and tomorrow in studio time', () => {
    expect(getReminderDateRange(NOW)).toEqual({
      fromDate: '2027-03-12',
      toDate: '2027-03-13',
    });
  });

  it('uses the studio date, not the UTC date, near midnight', () => {
    // 00:30 on March 13 in Belgrade is still March 12 in UTC.
    expect(getReminderDateRange(new Date('2027-03-12T23:30:00Z'))).toEqual({
      fromDate: '2027-03-13',
      toDate: '2027-03-14',
    });
  });
});

describe('marking a new booking as reminded', () => {
  it('marks a booking made less than 24 hours ahead, so no second message follows', () => {
    expect(getInitialReminderSentAt('2027-03-12', '18:00', NOW)).toBe(
      NOW.toISOString()
    );
  });

  it('leaves a booking further ahead for the reminder run', () => {
    expect(getInitialReminderSentAt('2027-03-14', '18:00', NOW)).toBeNull();
  });
});

describe('Telegram errors', () => {
  it('treats a blocked bot or a missing chat as permanent', () => {
    expect(isPermanentTelegramError({ response: { statusCode: 403 } })).toBe(
      true
    );
    expect(isPermanentTelegramError({ response: { statusCode: 400 } })).toBe(
      true
    );
  });

  it('retries rate limits, outages and network errors', () => {
    expect(isPermanentTelegramError({ response: { statusCode: 429 } })).toBe(
      false
    );
    expect(isPermanentTelegramError({ response: { statusCode: 502 } })).toBe(
      false
    );
    expect(isPermanentTelegramError(new Error('ETIMEDOUT'))).toBe(false);
    expect(isPermanentTelegramError(undefined)).toBe(false);
  });
});
