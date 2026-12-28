import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'test-results', 'playwright-report'] },
  js.configs.recommended,
  ...tseslint.configs.strict,
  { languageOptions: { globals: { ...globals.node, ...globals.browser } } },
  {
    // The rules know nothing about the screen, so they can be checked against the original game.
    files: ['src/game/**'],
    ignores: ['**/tests/**'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['**/web/**', 'node:*'] }],
      'no-restricted-globals': ['error', 'window', 'document', 'localStorage'],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random' }],
    },
  },
);
