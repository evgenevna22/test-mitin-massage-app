import { vi } from 'vitest';

export const TELEGRAM_USER = {
  id: 42,
  first_name: 'Anna',
  username: 'anna_client',
};

/** A minimal Telegram Mini App object: the app reads the user and opens links through it. */
export const installTelegramWebApp = () => {
  const webApp = {
    ready: vi.fn(),
    expand: vi.fn(),
    openLink: vi.fn(),
    initData: '',
    initDataUnsafe: {
      user: TELEGRAM_USER,
      auth_date: 0,
      hash: '',
    },
  };

  window.Telegram = {
    WebApp: webApp as unknown as TelegramWebApp,
  };

  return webApp;
};
