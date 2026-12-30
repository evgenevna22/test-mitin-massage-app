import { NextFunction, Request, Response } from 'express';
import { sendError } from '../helpers';
import { config } from '../types/config';
import { verifyTelegramInitData } from './telegram-init-data';

export const verifyTelegram = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (process.env.NODE_ENV === 'development') {
    const configuredDevId = config.DEV_TELEGRAM_USER_ID;
    const devMasterId =
      configuredDevId && config.MASTER_TELEGRAM_IDS.includes(configuredDevId)
        ? configuredDevId
        : config.MASTER_TELEGRAM_IDS[0];

    req.telegramUser = {
      id: Number(devMasterId),
      first_name: 'Dev',
      username: 'dev_user',
    };
    next();
    return;
  }

  // request must contain a spicific Telegram header to authenticate the user
  const verification = verifyTelegramInitData(
    req.headers['x-telegram-init-data'] as string | undefined,
    config.BOT_TOKEN
  );

  if (!verification.valid) {
    sendError(res, 401, verification.message);
    return;
  }

  req.telegramUser = verification.user;

  next();
};
