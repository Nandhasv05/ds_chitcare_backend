// AUTHOR : NANDHAKUMAR
// VERSION : 0.0.1
// DESCRIPTION : ESLint Config
// LAST EDITED : 14/08/2026   
import eslint from '@eslint/js';
import tseslint from 'typescript-eslint';

/********
 * ESLINT CONFIG
 *************************************************************/
export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ['dist/**', 'node_modules/**'],
  },
  {
    files: ['src/**/*.ts'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-namespace': 'off',
    },
  }
);
