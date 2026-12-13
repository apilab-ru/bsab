import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import prettier from 'eslint-config-prettier';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import react from 'eslint-plugin-react';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const SOURCE_FILES = ['**/*.{ts,tsx,js,jsx,mjs,cjs}'];

const REACT_PROJECTS = [
  'apps/web',
  'apps/local-web',
  'libs/ui-kit',
  'libs/shared',
];

const NODE_PROJECTS = [
  'apps/maps-api',
  'apps/local-api',
  'libs/bsab-shared',
  'libs/utils',
];

const TEST_FILES = ['**/*.{spec,test}.{ts,tsx,js,jsx}', '**/test-setup.ts'];

const NODE_CONFIG_FILES = [
  '*.{js,cjs,mjs,ts}',
  '**/jest.config.{js,ts}',
  '**/webpack.config.js',
  '**/.storybook/*.js',
];

/**
 * Formatting rules from specs/conventions.md. `npm run format` applies only these rules.
 */
export const FORMAT_RULES = {
  'no-nested-ternary': 'error',
  '@stylistic/padding-line-between-statements': [
    'error',
    { blankLine: 'always', prev: '*', next: ['function', 'if', 'return'] },
    { blankLine: 'always', prev: 'if', next: '*' },
  ],
};

export const IGNORES = [
  '**/dist',
  '**/coverage',
  '**/tmp',
  '**/node_modules',
  '**/*.d.ts',
];

/**
 * Builds glob patterns for source files inside the given project folders.
 */
function projectFiles(projects, extensions = '{ts,tsx,js,jsx}') {
  return projects.map((project) => `${project}/**/*.${extensions}`);
}

export default tseslint.config(
  {
    ignores: IGNORES,
  },

  {
    linterOptions: {
      reportUnusedDisableDirectives: 'warn',
    },
  },

  // Base rules for every source file.
  {
    files: SOURCE_FILES,
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    plugins: {
      '@stylistic': stylistic,
    },
    languageOptions: {
      ecmaVersion: 'latest',
      sourceType: 'module',
    },
    rules: {
      // Import libraries through the tsconfig path aliases, not relative paths.
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^(\\.\\./)+(libs|apps)/',
              message:
                'Import other projects through tsconfig path aliases (for example @bsab/shared/*).',
            },
          ],
        },
      ],

      ...FORMAT_RULES,
      eqeqeq: ['error', 'smart'],
      'no-var': 'error',
      'prefer-const': 'error',
      'object-shorthand': 'warn',

      '@typescript-eslint/no-empty-function': 'off',
      // Allow `interface A extends B {}` for declaration merging and named aliases.
      '@typescript-eslint/no-empty-object-type': [
        'error',
        { allowInterfaces: 'with-single-extends' },
      ],
      // Allow `declare global { namespace NodeJS {} }` augmentations.
      '@typescript-eslint/no-namespace': ['error', { allowDeclarations: true }],
      '@typescript-eslint/no-explicit-any': 'warn',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          argsIgnorePattern: '^_',
          varsIgnorePattern: '^_',
          caughtErrorsIgnorePattern: '^_',
          ignoreRestSiblings: true,
        },
      ],
    },
  },

  // Plain JavaScript files are not type-checked by TypeScript.
  {
    files: ['**/*.{js,jsx,mjs,cjs}'],
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },

  // React apps and libraries (browser).
  {
    files: projectFiles(REACT_PROJECTS),
    extends: [
      react.configs.flat.recommended,
      react.configs.flat['jsx-runtime'],
      reactHooks.configs.flat['recommended-latest'],
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: {
      globals: {
        ...globals.browser,
      },
    },
    settings: {
      react: { version: 'detect' },
    },
    rules: {
      'react/prop-types': 'off',
      'react/display-name': 'off',
      'react/self-closing-comp': 'warn',
      'react/jsx-no-useless-fragment': ['warn', { allowExpressions: true }],
      'react/jsx-curly-brace-presence': [
        'warn',
        { props: 'never', children: 'never' },
      ],
      'react/no-array-index-key': 'warn',
      // Map songs and local videos have no caption files.
      'jsx-a11y/media-has-caption': 'off',
      '@typescript-eslint/consistent-type-imports': [
        'warn',
        { fixStyle: 'inline-type-imports' },
      ],
    },
  },

  // NestJS and other Node.js projects.
  {
    files: projectFiles(NODE_PROJECTS),
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-console': ['warn', { allow: ['warn', 'error'] }],
    },
  },

  // Command-line scripts print their reports to the console.
  {
    files: ['apps/maps-api/scripts/**/*.ts'],
    rules: {
      'no-console': 'off',
    },
  },

  // Build, test runner and tool configuration files run in Node.js.
  {
    files: NODE_CONFIG_FILES,
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      'no-console': 'off',
    },
  },

  // Tests.
  {
    files: TEST_FILES,
    languageOptions: {
      globals: {
        ...globals.jest,
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },

  // Turn off rules that conflict with Prettier. Keep this last.
  prettier
);
