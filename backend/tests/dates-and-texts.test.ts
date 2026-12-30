import { describe, expect, it } from 'vitest';
import { getStudioDateTime, getStudioSlotStart } from '../src/helpers/dates';
import { buildSlotId } from '../src/helpers/slot-id';
import { botTexts, formatClient, formatSlotDate } from '../src/telegram/texts';

describe('studio time in Belgrade', () => {
  it('converts a slot to the right moment in winter and in summer', () => {
    expect(getStudioSlotStart('2027-01-15', '10:00').toISOString()).toBe(
      '2027-01-15T09:00:00.000Z'
    );
    expect(getStudioSlotStart('2027-07-15', '10:00').toISOString()).toBe(
      '2027-07-15T08:00:00.000Z'
    );
  });

  it('handles the days the clocks change', () => {
    // Clocks go forward at 02:00 on 2027-03-28 and back at 03:00 on 2027-10-31.
    expect(getStudioSlotStart('2027-03-28', '12:00').toISOString()).toBe(
      '2027-03-28T10:00:00.000Z'
    );
    expect(getStudioSlotStart('2027-10-31', '12:00').toISOString()).toBe(
      '2027-10-31T11:00:00.000Z'
    );
  });

  it('reads the current studio date and time', () => {
    expect(getStudioDateTime(new Date('2027-03-12T23:30:00Z'))).toEqual({
      date: '2027-03-13',
      time: '00:30',
    });
  });
});

describe('slot ids', () => {
  it('joins master, date and time', () => {
    expect(buildSlotId('1234567890', '2027-03-12', '20:30')).toBe(
      '1234567890_2027-03-12_20:30'
    );
  });
});

describe('bot texts', () => {
  it('writes dates in Russian', () => {
    expect(formatSlotDate('2027-03-12')).toBe('пятница, 12 марта');
    expect(botTexts.clientBooked('2027-03-12', '20:30')).toBe(
      'Вы записаны: пятница, 12 марта, 20:30.'
    );
  });

  it('names a client by nickname, then name, then a fallback', () => {
    expect(formatClient({ userName: 'Anna', userNickname: 'anna_client' })).toBe(
      '@anna_client'
    );
    expect(formatClient({ userName: 'Anna', userNickname: null })).toBe('Anna');
    expect(formatClient({})).toBe('клиент');
  });
});
