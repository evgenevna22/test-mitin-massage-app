import { describe, expect, it } from 'vitest';
import {
  getBookingFailure,
  getCancelBookingFailure,
} from '../src/services/booking-rules';

// 10:00 in Belgrade on 2027-03-12 is 09:00 UTC (winter time, UTC+1).
const SLOT_START = new Date('2027-03-12T09:00:00Z');
const CLIENT_ID = 42;

const bookedSlot = {
  status: 'booked' as const,
  userId: CLIENT_ID,
  date: '2027-03-12',
  time: '10:00',
};

describe('booking a slot', () => {
  it('allows a free slot', () => {
    expect(
      getBookingFailure({ status: 'free', time: '10:00' }, false)
    ).toBeNull();
  });

  it('rejects a slot that is already booked', () => {
    expect(
      getBookingFailure({ status: 'booked', time: '10:00' }, false)
    ).toEqual({
      status: 409,
      message: 'Slot is already booked',
    });
  });

  it('allows a 90-minute massage only at 20:30', () => {
    expect(
      getBookingFailure({ status: 'free', time: '20:30' }, true)
    ).toBeNull();
    expect(getBookingFailure({ status: 'free', time: '18:00' }, true)).toEqual({
      status: 400,
      message: '90-minute massages are available only at 20:30',
    });
  });

  it('reports a taken slot before the 90-minute rule', () => {
    expect(
      getBookingFailure({ status: 'booked', time: '18:00' }, true)?.status
    ).toBe(409);
  });
});

describe('cancelling a booking', () => {
  const minuteBefore = new Date(SLOT_START.getTime() - 60_000);

  it('allows the owner to cancel before the start', () => {
    expect(
      getCancelBookingFailure(bookedSlot, CLIENT_ID, minuteBefore)
    ).toBeNull();
  });

  it("does not let a client cancel someone else's booking", () => {
    expect(getCancelBookingFailure(bookedSlot, 7, minuteBefore)).toMatchObject({
      status: 403,
      reason: 'forbidden',
    });
  });

  it('does not cancel a slot that is already free', () => {
    expect(
      getCancelBookingFailure(
        { ...bookedSlot, status: 'free', userId: null },
        CLIENT_ID,
        minuteBefore
      )
    ).toMatchObject({ status: 409, reason: 'already_free' });
  });

  it('does not cancel a booking that has started, in studio time', () => {
    expect(
      getCancelBookingFailure(bookedSlot, CLIENT_ID, SLOT_START)
    ).toMatchObject({
      status: 409,
      reason: 'already_started',
    });
    expect(
      getCancelBookingFailure(
        bookedSlot,
        CLIENT_ID,
        new Date('2027-03-13T00:00:00Z')
      )
    ).toMatchObject({ reason: 'already_started' });
  });

  it('uses summer time after the clocks change', () => {
    // 10:00 in Belgrade on 2027-04-12 is 08:00 UTC (summer time, UTC+2).
    const summerSlot = { ...bookedSlot, date: '2027-04-12' };

    expect(
      getCancelBookingFailure(
        summerSlot,
        CLIENT_ID,
        new Date('2027-04-12T07:59:00Z')
      )
    ).toBeNull();
    expect(
      getCancelBookingFailure(
        summerSlot,
        CLIENT_ID,
        new Date('2027-04-12T08:00:00Z')
      )
    ).toMatchObject({ reason: 'already_started' });
  });
});
