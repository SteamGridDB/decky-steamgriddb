import react from '@eslint-react/eslint-plugin';
import js from '@eslint/js';
import stylistic from '@stylistic/eslint-plugin';
import typescriptEslint from '@typescript-eslint/eslint-plugin';
import { defineConfig, globalIgnores } from 'eslint/config';
import { flatConfigs } from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

export default defineConfig([globalIgnores(['**/dump-strings.js']), {
  files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
  extends: [
    js.configs.recommended,
    typescriptEslint.configs['flat/recommended'],
    react.configs['recommended-typescript'],
    flatConfigs.recommended,
    flatConfigs.typescript,
  ],

  plugins: {
    '@stylistic': stylistic,
    'react-hooks': reactHooks,
  },

  languageOptions: {
    globals: {
      ...globals.browser,
      ...globals.node,
    },
    ecmaVersion: 'latest',
    sourceType: 'module',
  },

  settings: {
    'react-x': {
      version: '19.1.1',
    },
  },

  rules: {
    indent: ['error', 2],
    'linebreak-style': ['error', 'unix'],
    quotes: ['error', 'single'],
    semi: ['error', 'always'],

    'no-multiple-empty-lines': ['error', {
      max: 1,
      maxEOF: 1,
    }],

    'comma-style': ['error', 'last'],

    'comma-dangle': ['error', {
      arrays: 'always-multiline',
      objects: 'always-multiline',
      imports: 'always-multiline',
      exports: 'always-multiline',
      functions: 'never',
    }],

    'object-curly-spacing': ['error', 'always'],

    'object-curly-newline': ['error', {
      ImportDeclaration: {
        multiline: true,
        minProperties: 6,
      },
    }],

    'quote-props': ['error', 'as-needed'],
    'arrow-parens': ['error', 'always'],
    'no-trailing-spaces': ['error'],
    'jsx-quotes': ['error', 'prefer-double'],
    'no-multi-spaces': 'error',
    'no-duplicate-imports': 'error',

    // Keep hook diagnostics and existing inline directives on react-hooks.
    '@eslint-react/rules-of-hooks': 'off',
    '@eslint-react/exhaustive-deps': 'off',
    'react-hooks/rules-of-hooks': 'error',
    'react-hooks/exhaustive-deps': 'warn',

    '@stylistic/jsx-shorthand-boolean': 'error',
    '@stylistic/jsx-wrap-multilines': ['error', {
      declaration: 'parens-new-line',
      assignment: 'parens-new-line',
      return: 'parens-new-line',
      arrow: 'parens-new-line',
      condition: 'parens-new-line',
      logical: 'parens-new-line',
      prop: 'ignore',
    }],

    '@stylistic/jsx-tag-spacing': ['error', {
      closingSlash: 'never',
      beforeSelfClosing: 'always',
      afterOpening: 'never',
      beforeClosing: 'proportional-always',
    }],

    '@stylistic/jsx-curly-spacing': ['error', {
      when: 'never',
      children: true,
    }],

    '@stylistic/jsx-self-closing-comp': 'error',
    '@stylistic/jsx-closing-bracket-location': 'error',

    '@typescript-eslint/ban-ts-comment': [2, {
      'ts-ignore': 'allow-with-description',
    }],

    '@typescript-eslint/no-explicit-any': 'off',
    'import-x/no-unresolved': 'off',
    'import-x/no-named-as-default': 'off',
    'import-x/first': 'error',

    'import-x/order': ['error', {
      groups: [
        'builtin',
        'external',
        'internal',
        'parent',
        'sibling',
        'index',
        'object',
        'type',
      ],

      'newlines-between': 'always',
    }],
    'no-unused-vars': 'off',
    '@typescript-eslint/no-unused-vars': 'off',
  },
}]);
