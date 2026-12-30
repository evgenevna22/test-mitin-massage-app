import { afterEach, beforeEach, vi } from 'vitest';
import { enableAutoUnmount } from '@vue/test-utils';
import { installTelegramWebApp } from './helpers/telegram';

enableAutoUnmount(afterEach);

beforeEach(() => {
  sessionStorage.clear();
  installTelegramWebApp();
});

afterEach(() => {
  vi.useRealTimers();
});
