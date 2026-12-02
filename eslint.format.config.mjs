import stylistic from '@stylistic/eslint-plugin';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';
import { FORMAT_RULES, IGNORES } from './eslint.config.mjs';

/**
 * Format-only ESLint config. `npm run format` and `npm run format:check` use it
 * so that formatting does not apply or report the other lint rules.
 */
export default [
  { ignores: IGNORES },

  {
    files: ['**/*.{ts,tsx,js,jsx,mjs,cjs}'],
    // Other plugins are loaded only so that eslint-disable comments for their rules resolve.
    plugins: {
      '@stylistic': stylistic,
      '@typescript-eslint': tseslint.plugin,
      react,
      'react-hooks': reactHooks,
      'jsx-a11y': jsxA11y,
    },
    languageOptions: {
      parser: tseslint.parser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    linterOptions: {
      reportUnusedDisableDirectives: 'off',
    },
    rules: FORMAT_RULES,
  },
];
