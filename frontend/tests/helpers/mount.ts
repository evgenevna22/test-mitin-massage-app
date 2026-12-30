import { vi } from 'vitest';
import {
  flushPromises,
  type DOMWrapper,
  type VueWrapper,
} from '@vue/test-utils';
import { createPinia } from 'pinia';
import PrimeVue from 'primevue/config';
import ToastService from 'primevue/toastservice';
import type { Plugin } from 'vue';

/** Plugins the app installs in main.ts, without the visual theme. */
export const createAppPlugins = (): Array<Plugin | [Plugin, ...unknown[]]> => [
  createPinia(),
  [PrimeVue, { theme: 'none' }],
  ToastService,
];

/** Lets mocked API calls resolve and the components re-render. */
export const settle = async () => {
  await flushPromises();
  // Async components (Skeleton, CopyText, dialogs) are loaded with dynamic imports.
  await vi.dynamicImportSettled();
  await flushPromises();
};

type Wrapper = VueWrapper | DOMWrapper<Element>;

/** Finds a button by its visible label or its aria-label. */
export const findButton = (wrapper: Wrapper, label: string) => {
  const button = wrapper
    .findAll('button')
    .find(
      (candidate) =>
        candidate.text().trim() === label ||
        candidate.attributes('aria-label') === label
    );

  if (!button) {
    throw new Error(`Button "${label}" is not rendered`);
  }

  return button;
};

export const isDisabled = (element: DOMWrapper<Element>) =>
  element.attributes('disabled') !== undefined;

/** An error shaped like the one axios throws for a backend error response. */
export const createBackendError = (status: number, message: string) =>
  Object.assign(new Error(`Request failed with status code ${status}`), {
    isAxiosError: true,
    response: { status, data: { error: message } },
  });
