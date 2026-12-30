import { afterEach, beforeEach, vi } from 'vitest';
import { enableAutoUnmount } from '@vue/test-utils';
import { installTelegramWebApp } from './helpers/telegram';

enableAutoUnmount(afterEach);

// jsdom has no ResizeObserver; PrimeVue's auto-resizing Textarea needs one.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

globalThis.ResizeObserver ??= ResizeObserverStub;

beforeEach(() => {
  sessionStorage.clear();
  installTelegramWebApp();
});

afterEach(() => {
  vi.useRealTimers();
});
