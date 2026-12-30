import eslint from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import eslintPluginVue from 'eslint-plugin-vue';
import globals from 'globals';
import typescriptEslint from 'typescript-eslint';

export default typescriptEslint.config(
  {
    ignores: ['**/dist/**', '**/coverage/**', '**/*.d.ts'],
  },
  eslint.configs.recommended,
  ...typescriptEslint.configs.recommended,
  ...eslintPluginVue.configs['flat/recommended'],
  {
    files: ['src/**/*.{ts,vue}', 'tests/**/*.ts'],
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        parser: typescriptEslint.parser,
      },
    },
    rules: {
      // TypeScript reports undefined names with better type information.
      'no-undef': 'off',
      // Project components already use concise names such as Calendar and Hero.
      'vue/multi-word-component-names': 'off',
      // Optional TypeScript props are meant to be undefined when not passed.
      'vue/require-default-prop': 'off',
    },
  },
  {
    files: ['tests/**/*.ts'],
    rules: {
      // Test helpers define small stub components next to each other.
      'vue/one-component-per-file': 'off',
    },
  },
  // Prettier owns formatting; this turns off the style rules that would fight it.
  eslintConfigPrettier,
);
