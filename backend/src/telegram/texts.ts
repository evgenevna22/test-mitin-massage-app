// All user-facing Telegram texts live here, so the bot's language can be changed in one place.

type ClientInfo = {
  userName?: string | null;
  userNickname?: string | null;
};

const dateFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

// "2026-12-30" -> "среда, 30 декабря"
export const formatSlotDate = (date: string) =>
  dateFormatter.format(new Date(`${date}T00:00:00.000Z`));

const formatSlot = (date: string, time: string) =>
  `${formatSlotDate(date)}, ${time}`;

export const formatClient = ({ userName, userNickname }: ClientInfo) => {
  if (userNickname) {
    return `@${userNickname}`;
  }

  return userName || 'клиент';
};

export const botTexts = {
  start: 'Добро пожаловать в Mitin Massage! Здесь можно записаться на массаж.',
  startButton: 'Записаться',
  cancelBookingButton: 'Отменить запись',

  clientBooked: (date: string, time: string) =>
    `Вы записаны: ${formatSlot(date, time)}.`,
  masterBooked: (date: string, time: string, client: ClientInfo) =>
    `Новая запись: ${formatSlot(date, time)}, ${formatClient(client)}.`,

  clientRescheduled: (date: string, time: string) =>
    `Вашу запись перенесли: ${formatSlot(date, time)}.`,

  masterBookingDeleted: (date: string, time: string, client: ClientInfo) =>
    `Запись ${formatClient(client)} (${formatSlot(date, time)}) удалена.`,
  clientCancelledByMaster: (date: string, time: string) =>
    `Ваша запись (${formatSlot(date, time)}) отменена мастером.`,

  clientManualBooked: (date: string, time: string) =>
    `Вас записали на массаж: ${formatSlot(date, time)}.`,
  masterManualBooked: (date: string, time: string, client: ClientInfo) =>
    `Запись создана вручную: ${formatClient(client)}, ${formatSlot(date, time)}.`,

  clientReminder: (date: string, time: string) =>
    `Напоминаем о записи на массаж: ${formatSlot(date, time)}. Если не получается прийти, отмените запись кнопкой ниже.`,

  cancelSuccessToast: 'Запись отменена',
  cancelSuccessSuffix: 'Запись отменена.',
  masterClientCancelled: (date: string, time: string, client: ClientInfo) =>
    `Клиент ${formatClient(client)} отменил запись: ${formatSlot(date, time)}.`,
  cancelAlreadyFree: 'Эта запись уже отменена',
  cancelForbidden: 'Эту запись нельзя отменить',
  cancelAlreadyStarted: 'Время записи уже наступило, отменить её нельзя',
  cancelFailed: 'Не получилось отменить запись. Попробуйте ещё раз позже.',
};
