import eslint from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import sonarjs from 'eslint-plugin-sonarjs';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const ALLOWED_NUMBERS = [-1, 0, 1];

export default defineConfig(
  globalIgnores([
    '**/node_modules/',
    '**/dist/',
    '**/coverage/',
    '**/.expo/',
    '**/web-build/',
    'eslint.config.mjs',
  ]),
  eslint.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  sonarjs.configs.recommended,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      'no-magic-numbers': 'off',
      '@typescript-eslint/no-magic-numbers': [
        'error',
        {
          ignore: ALLOWED_NUMBERS,
          ignoreEnums: true,
          ignoreNumericLiteralTypes: true,
          ignoreReadonlyClassProperties: true,
          ignoreTypeIndexes: true,
          enforceConst: true,
        },
      ],
    },
  },
  {
    files: ['mobile/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    // mongosh script: its globals come from the shell, and its numbers are the reference case.
    files: ['scripts/mongo-init.js'],
    languageOptions: {
      sourceType: 'script',
      globals: { ...globals.node, db: 'readonly', ObjectId: 'readonly' },
    },
    rules: { '@typescript-eslint/no-magic-numbers': 'off' },
  },
  {
    files: [
      '**/*.spec.{ts,tsx}',
      '**/test/fixtures/**/*.ts',
      'mobile/src/test-support/**/*.ts',
      'packages/reference-case/src/**/*.ts',
    ],
    rules: {
      // Tests compare against concrete values calculated by hand.
      '@typescript-eslint/no-magic-numbers': 'off',
      // Tests compare values the domain has already rounded to a fixed number of decimals,
      // so exact equality is the intended assertion.
      'sonarjs/no-floating-point-equality': 'off',
    },
  },
  prettier,
);
