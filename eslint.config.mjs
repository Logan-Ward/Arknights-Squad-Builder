// ESLint for both workspaces. Aimed at bugs that compile cleanly, not style:
// formatting is Prettier's job, and eslint-config-prettier (last) turns off
// every rule that would fight it.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default tseslint.config(
  { ignores: ['**/dist/**', '**/node_modules/**', '.claude/**'] },

  js.configs.recommended,
  tseslint.configs.recommended,

  // Type-aware rules need each file's tsconfig; the project service finds it.
  // vite.config.ts sits outside client/tsconfig.json's `include`.
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['client/vite.config.ts'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // An un-awaited promise's rejection vanishes; on the server it can also
      // escape asyncRoute and stop the process. react-router's navigate() is
      // typed as maybe-async but only returns a promise under a data router,
      // which this app doesn't use.
      '@typescript-eslint/no-floating-promises': [
        'error',
        {
          allowForKnownSafeCalls: [
            { from: 'package', package: 'react-router', name: 'NavigateFunction' },
          ],
        },
      ],
      // Catches an async function passed where a void callback is expected,
      // e.g. as Express middleware. JSX event handlers are exempt: React ignores
      // their return value, and each async handler here catches its own errors.
      '@typescript-eslint/no-misused-promises': [
        'error',
        { checksVoidReturn: { attributes: false } },
      ],
      // Matches tsconfig's noUnusedParameters convention: a leading _ opts out.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrors: 'none' },
      ],
    },
  },

  // Plain JS (this file) has no tsconfig, so it gets the untyped rules only.
  { files: ['**/*.{js,mjs}'], ...tseslint.configs.disableTypeChecked },

  {
    files: ['client/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    // Only the two classic hook rules. The plugin's newer React Compiler rules
    // flag patterns that are fine without the compiler, which isn't used here.
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },

  {
    files: ['server/**/*.ts'],
    languageOptions: { globals: globals.node },
  },

  prettier,
);
