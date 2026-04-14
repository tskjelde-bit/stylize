import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import svelte from 'eslint-plugin-svelte';
import svelteParser from 'svelte-eslint-parser';
import globals from 'globals';

/** @type {import('eslint').Linter.Config[]} */
export default [
  {
    ignores: ['dist/', 'node_modules/', '.planning/', 'coverage/', 'public/'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...svelte.configs['flat/recommended'],
  {
    files: ['**/*.svelte'],
    languageOptions: {
      parser: svelteParser,
      parserOptions: {
        parser: tseslint.parser,
        extraFileExtensions: ['.svelte'],
      },
      globals: {
        ...globals.browser,
      },
    },
  },
  {
    files: ['src/lib/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['svelte', 'svelte/*'],
              message:
                'Domain layer must remain pure. Svelte imports are forbidden under src/lib/domain/** (FARGE-08).',
            },
            {
              group: ['$app/*'],
              message:
                'Domain layer must remain pure. SvelteKit $app imports are forbidden (FARGE-08).',
            },
            {
              group: ['$lib/stores/*', '$lib/state/*'],
              message:
                'Domain layer must remain pure. Store/state imports are forbidden (FARGE-08).',
            },
            {
              group: ['*.svelte'],
              message:
                'Domain layer must remain pure. Component imports are forbidden (FARGE-08).',
            },
          ],
        },
      ],
    },
  },
];
