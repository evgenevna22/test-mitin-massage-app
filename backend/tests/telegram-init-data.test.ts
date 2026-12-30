import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  isSameSignature,
  verifyTelegramInitData,
} from '../src/middleware/telegram-init-data';

const BOT_TOKEN = '123456:test-token';
const NOW = 1_800_000_000;
const USER = { id: 42, first_name: 'Anna', username: 'anna_client' };

// Signs initData the way Telegram does, written out here independently of the app code.
const signInitData = (fields: Record<string, string>, botToken = BOT_TOKEN) => {
  const checkString = Object.keys(fields)
    .sort()
    .map((key) => `${key}=${fields[key]}`)
    .join('\n');
  const secret = createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = createHmac('sha256', secret).update(checkString).digest('hex');

  return new URLSearchParams({ ...fields, hash }).toString();
};

const validFields = (authDate = NOW - 60) => ({
  auth_date: String(authDate),
  query_id: 'AAH',
  user: JSON.stringify(USER),
});

describe('Telegram Mini App sign-in check', () => {
  it('accepts data signed with the bot token and returns the user', () => {
    expect(
      verifyTelegramInitData(signInitData(validFields()), BOT_TOKEN, NOW)
    ).toEqual({
      valid: true,
      user: USER,
    });
  });

  it('rejects data signed with another bot token', () => {
    const initData = signInitData(validFields(), '999:other-token');

    expect(verifyTelegramInitData(initData, BOT_TOKEN, NOW)).toEqual({
      valid: false,
      message: 'There is no user data',
    });
  });

  it('rejects data where the user was changed after signing', () => {
    const params = new URLSearchParams(signInitData(validFields()));
    params.set('user', JSON.stringify({ ...USER, id: 1 }));

    expect(
      verifyTelegramInitData(params.toString(), BOT_TOKEN, NOW).valid
    ).toBe(false);
  });

  it('rejects data older than an hour', () => {
    const initData = signInitData(validFields(NOW - 3601));

    expect(verifyTelegramInitData(initData, BOT_TOKEN, NOW)).toEqual({
      valid: false,
      message: 'initData устарел',
    });
  });

  it('rejects missing data, a missing hash and a missing date', () => {
    expect(verifyTelegramInitData(undefined, BOT_TOKEN, NOW).valid).toBe(false);
    expect(verifyTelegramInitData('', BOT_TOKEN, NOW).valid).toBe(false);
    expect(
      verifyTelegramInitData('auth_date=1&user=%7B%7D', BOT_TOKEN, NOW)
    ).toEqual({ valid: false, message: 'hash is empty' });
    expect(verifyTelegramInitData('hash=abc', BOT_TOKEN, NOW)).toEqual({
      valid: false,
      message: 'authDate is empty',
    });
  });

  it('rejects a hash of the wrong length instead of throwing', () => {
    const params = new URLSearchParams(signInitData(validFields()));
    params.set('hash', params.get('hash')!.slice(0, 10));

    expect(verifyTelegramInitData(params.toString(), BOT_TOKEN, NOW)).toEqual({
      valid: false,
      message: 'There is no user data',
    });
  });
});

describe('signature comparison', () => {
  it('matches only identical signatures', () => {
    expect(isSameSignature('a1b2c3', 'a1b2c3')).toBe(true);
    expect(isSameSignature('a1b2c3', 'a1b2c4')).toBe(false);
  });

  it('returns false for different lengths, including multi-byte characters', () => {
    expect(isSameSignature('a1b2c3', 'a1b2')).toBe(false);
    expect(isSameSignature('a1b2c3', '')).toBe(false);
    expect(isSameSignature('a1b2c3', 'a1b2cё')).toBe(false);
  });
});
