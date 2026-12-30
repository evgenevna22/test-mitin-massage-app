export type MassageOption = {
  value: string;
  durationInMinutes: number;
  durationLabel: string;
  priceLabel: string;
};

// Mitya's price list as shown in the booking flow design.
export const MASSAGE_OPTIONS: MassageOption[] = [
  {
    value: 'classic massage',
    durationInMinutes: 60,
    durationLabel: '1 час',
    priceLabel: '4 500 RSD',
  },
  {
    value: 'relax massage',
    durationInMinutes: 60,
    durationLabel: '1 час',
    priceLabel: '4 500 RSD',
  },
  {
    value: '1 hour back massage',
    durationInMinutes: 60,
    durationLabel: '1 час',
    priceLabel: '4 500 RSD',
  },
  {
    value: '40 min. back massage',
    durationInMinutes: 40,
    durationLabel: '40 минут',
    priceLabel: '3 500 RSD',
  },
  {
    value: '40 min. leg massage',
    durationInMinutes: 40,
    durationLabel: '40 минут',
    priceLabel: '3 500 RSD',
  },
];

/** The backend accepts 90-minute sessions only for this slot time. */
export const NINETY_MINUTE_SLOT_TIME = '20:30';
export const EXTENDED_SESSION_IN_MINUTES = 90;

export const getMassageOption = (value: string) =>
  MASSAGE_OPTIONS.find((option) => option.value === value) ?? null;

export const getSessionDuration = (
  massageType: string,
  is90MinuteMassage?: boolean
) => {
  if (is90MinuteMassage) {
    return EXTENDED_SESSION_IN_MINUTES;
  }

  return getMassageOption(massageType)?.durationInMinutes ?? 60;
};

const toDate = (date: string) => new Date(`${date}T12:00:00`);

// An empty or broken date (e.g. the review step opened with an empty form before
// it redirects) must not throw, or the page fails to render.
const formatDate = (date: string, options: Intl.DateTimeFormatOptions) => {
  const value = toDate(date);

  return Number.isNaN(value.getTime())
    ? ''
    : new Intl.DateTimeFormat('ru', options).format(value);
};

/** "2026-11-18" -> "среда, 18 ноября" */
export const formatBookingDate = (date: string) =>
  formatDate(date, { weekday: 'long', day: 'numeric', month: 'long' });

/** "2026-11-18" -> "18 ноября" */
export const formatBookingDay = (date: string) =>
  formatDate(date, { day: 'numeric', month: 'long' });
