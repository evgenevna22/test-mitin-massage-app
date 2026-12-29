import { bot } from './bot';
import { botTexts } from './texts';

export const CANCEL_BOOKING_CALLBACK_PREFIX = 'cancel_booking:';

export class TelegramService {
  static sendMasterNotification = async (masterId: string, text: string) => {
    return bot.sendMessage(Number(masterId), text);
  };

  static sendClientNotification = async (id: number, text: string) => {
    return bot.sendMessage(id, text);
  };

  static sendClientBookingNotification = async (
    id: number,
    slotId: string,
    text: string
  ) => {
    return bot.sendMessage(id, text, {
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: botTexts.cancelBookingButton,
              callback_data: `${CANCEL_BOOKING_CALLBACK_PREFIX}${slotId}`,
            },
          ],
        ],
      },
    });
  };
}
