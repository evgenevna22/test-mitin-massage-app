// Checks the Mini App's initData signature without Express, so it can be unit tested.
// https://core.telegram.org/bots/webapps#validating-data-received-via-the-mini-app
import { createHmac, timingSafeEqual } from 'node:crypto';

export type TelegramUser = Express.Request['telegramUser'];

export type InitDataVerification =
  | { valid: true; user: TelegramUser }
  | { valid: false; message: string };

// The data must not be older than an hour.
export const INIT_DATA_MAX_AGE_IN_SECONDS = 3600;

const NO_USER_DATA_MESSAGE = 'There is no user data';

/** Builds the string Telegram signs: every field but `hash`, sorted, as key=value lines. */
export const buildInitDataCheckString = (params: URLSearchParams) =>
  Array.from(params.entries())
    .filter(([key]) => key !== 'hash')
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join('\n');

export const signInitDataCheckString = (
  checkString: string,
  botToken: string
) => {
  const secretKey = createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();

  return createHmac('sha256', secretKey).update(checkString).digest('hex');
};

/**
 * Compares two hex signatures in constant time, so the response time
 * doesn't reveal how many leading characters of a forged hash were right.
 */
export const isSameSignature = (expectedHex: string, actualHex: string) => {
  const expected = Buffer.from(expectedHex, 'utf8');
  const actual = Buffer.from(actualHex, 'utf8');

  // timingSafeEqual throws on buffers of different length.
  return expected.length === actual.length && timingSafeEqual(expected, actual);
};

export const verifyTelegramInitData = (
  initData: string | undefined,
  botToken: string,
  nowInSeconds = Math.floor(Date.now() / 1000)
): InitDataVerification => {
  if (!initData) {
    return { valid: false, message: NO_USER_DATA_MESSAGE };
  }

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  const authDate = params.get('auth_date');

  if (!hash) {
    return { valid: false, message: 'hash is empty' };
  }

  if (!authDate) {
    return { valid: false, message: 'authDate is empty' };
  }

  if (nowInSeconds - parseInt(authDate) > INIT_DATA_MAX_AGE_IN_SECONDS) {
    return { valid: false, message: 'initData устарел' };
  }

  const expectedHash = signInitDataCheckString(
    buildInitDataCheckString(params),
    botToken
  );

  if (!isSameSignature(expectedHash, hash)) {
    return { valid: false, message: NO_USER_DATA_MESSAGE };
  }

  return { valid: true, user: JSON.parse(params.get('user') ?? '{}') };
};
