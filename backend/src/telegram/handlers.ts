import type TelegramBot from 'node-telegram-bot-api';

import { bot } from './bot';
import { botTexts } from './texts';
import { CANCEL_BOOKING_CALLBACK_PREFIX, TelegramService } from './service';
import { config } from '../types/config';
import { cancelClientBooking } from '../services/client-booking';

const getCancelFailureText = (
  reason: 'not_found' | 'already_free' | 'forbidden' | 'already_started'
) => {
  switch (reason) {
    case 'not_found':
    case 'already_free':
      return botTexts.cancelAlreadyFree;
    case 'forbidden':
      return botTexts.cancelForbidden;
    case 'already_started':
      return botTexts.cancelAlreadyStarted;
  }
};

// Removes the inline button so an outdated "Cancel" cannot be pressed again.
const removeCancelButton = async (
  message: TelegramBot.Message | undefined,
  suffix?: string
) => {
  if (!message) {
    return;
  }

  const target = { chat_id: message.chat.id, message_id: message.message_id };

  if (suffix && message.text) {
    await bot.editMessageText(`${message.text}\n\n${suffix}`, target);
    return;
  }

  await bot.editMessageReplyMarkup({ inline_keyboard: [] }, target);
};

const handleCancelBooking = async (
  query: TelegramBot.CallbackQuery,
  slotId: string
) => {
  try {
    const result = await cancelClientBooking(slotId, query.from.id);

    if (!result.success) {
      await bot.answerCallbackQuery(query.id, {
        text: getCancelFailureText(result.reason),
      });

      if (result.reason !== 'forbidden') {
        await removeCancelButton(query.message).catch((error) =>
          console.error('Failed to remove the cancel button:', error)
        );
      }
      return;
    }

    const { slot } = result;

    await bot.answerCallbackQuery(query.id, {
      text: botTexts.cancelSuccessToast,
    });

    const followUps = await Promise.allSettled([
      removeCancelButton(query.message, botTexts.cancelSuccessSuffix),
      TelegramService.sendMasterNotification(
        slot.masterId,
        botTexts.masterClientCancelled(slot.date, slot.time, slot)
      ),
    ]);

    followUps.forEach((followUp) => {
      if (followUp.status === 'rejected') {
        console.error(
          'Failed to finish booking cancellation:',
          followUp.reason
        );
      }
    });
  } catch (error) {
    console.error('Error while cancelling from Telegram:', error);

    await bot
      .answerCallbackQuery(query.id, { text: botTexts.cancelFailed })
      .catch((answerError) =>
        console.error('Failed to answer callback query:', answerError)
      );
  }
};

export const registerBotHandlers = () => {
  bot.onText(/\/start/, (message) => {
    const chatId = message.chat.id;

    bot
      .sendMessage(chatId, botTexts.start, {
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: botTexts.startButton,
                web_app: { url: config.FRONTEND_URL },
              },
            ],
          ],
        },
      })
      .catch((error) => console.error('Failed to answer /start:', error));
  });

  bot.on('callback_query', (query) => {
    const data = query.data ?? '';

    if (data.startsWith(CANCEL_BOOKING_CALLBACK_PREFIX)) {
      void handleCancelBooking(
        query,
        data.slice(CANCEL_BOOKING_CALLBACK_PREFIX.length)
      );
      return;
    }

    bot
      .answerCallbackQuery(query.id)
      .catch((error) =>
        console.error('Failed to answer callback query:', error)
      );
  });
};
