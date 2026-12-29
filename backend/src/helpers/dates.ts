import { STUDIO_TIME_ZONE } from '../consts';

export const isYearValid = (year: string) => /^\d{4}$/.test(year);

export const isMonthValid = (month: string) => /^(0[1-9]|1[0-2])$/.test(month);

export const getStudioDateTime = (date = new Date()) => {
  const dateTimeParts = new Intl.DateTimeFormat('en-GB', {
    timeZone: STUDIO_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const dateTimeValues = Object.fromEntries(
    dateTimeParts.map(({ type, value }) => [type, value])
  );

  return {
    date: `${dateTimeValues.year}-${dateTimeValues.month}-${dateTimeValues.day}`,
    time: `${dateTimeValues.hour}:${dateTimeValues.minute}`,
  };
};

const getTimeZoneOffsetInMs = (timestamp: number, timeZone: string) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-GB', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(timestamp))
      .map(({ type, value }) => [type, value])
  );
  const zonedAsUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second)
  );

  return zonedAsUtc - Math.floor(timestamp / 1000) * 1000;
};

// Converts a slot's studio-local date ("YYYY-MM-DD") and time ("HH:mm") into an absolute moment.
export const getStudioSlotStart = (date: string, time: string): Date => {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute);
  const firstGuess =
    localAsUtc - getTimeZoneOffsetInMs(localAsUtc, STUDIO_TIME_ZONE);

  return new Date(
    localAsUtc - getTimeZoneOffsetInMs(firstGuess, STUDIO_TIME_ZONE)
  );
};
