import stylistic from '@stylistic/eslint-plugin';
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
    plugins: { '@stylistic': stylistic },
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
