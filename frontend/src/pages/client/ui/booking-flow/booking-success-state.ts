/** Booking details handed to the success screen through history state, after the form is cleared. */
export type BookingSuccessState = {
  massageType: string;
  date: string;
  time: string;
  durationInMinutes: number;
};

export const isBookingSuccessState = (
  value: unknown
): value is BookingSuccessState => {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const state = value as Record<string, unknown>;

  return (
    typeof state.massageType === 'string' &&
    typeof state.date === 'string' &&
    typeof state.time === 'string' &&
    typeof state.durationInMinutes === 'number'
  );
};
