import { describe, expect, it } from 'vitest';
import {
  createTimeSlots,
  findSlotSpacingConflict,
} from '../src/services/slot-schedule';

describe('slot times for a working day', () => {
  it('starts a session every 90 minutes: one hour of massage and a 30-minute break', () => {
    expect(
      createTimeSlots('2027-03-12', { start: '10:00', end: '18:00' })
    ).toEqual(['10:00', '11:30', '13:00', '14:30', '16:00', '17:30']);
  });

  it('includes a session that starts exactly at the end time', () => {
    expect(
      createTimeSlots('2027-03-12', { start: '17:30', end: '20:30' })
    ).toEqual(['17:30', '19:00', '20:30']);
  });

  it('never starts a session after the end time', () => {
    expect(
      createTimeSlots('2027-03-12', { start: '16:15', end: '19:00' })
    ).toEqual(['16:15', '17:45']);
  });

  it('does not run past midnight', () => {
    expect(
      createTimeSlots('2027-03-12', { start: '22:00', end: '23:30' })
    ).toEqual(['22:00', '23:30']);
  });
});

describe('slot spacing check', () => {
  it('accepts slots at least 90 minutes apart', () => {
    expect(
      findSlotSpacingConflict(
        '2027-03-12',
        new Set(['10:00']),
        new Set(['11:30', '13:00'])
      )
    ).toBeNull();
  });

  it('rejects a slot closer than 90 minutes to an existing one', () => {
    expect(
      findSlotSpacingConflict(
        '2027-03-12',
        new Set(['10:00']),
        new Set(['11:00'])
      )
    ).toEqual({
      date: '2027-03-12',
      candidate: '11:00',
      conflictingTime: '10:00',
    });
  });

  it('rejects requested slots that are too close to each other', () => {
    expect(
      findSlotSpacingConflict(
        '2027-03-12',
        new Set(),
        new Set(['10:00', '10:30'])
      )
    ).not.toBeNull();
  });

  it('lets the master save the same hours again', () => {
    expect(
      findSlotSpacingConflict(
        '2027-03-12',
        new Set(['10:00', '11:30']),
        new Set(['10:00', '11:30'])
      )
    ).toBeNull();
  });
});
