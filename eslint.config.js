import js from '@eslint/js';
import ts from 'typescript-eslint';

export default ts.config(
  { ignores: ['assets/', 'node_modules/', 'outils/', 'sw.js'] },
  js.configs.recommended,
  ...ts.configs.strict,
  {
    rules: {
      'max-lines': ['error', 300],
      'max-lines-per-function': ['error', { max: 60, skipBlankLines: true, skipComments: true }],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  { files: ['tests/**'], rules: { 'max-lines-per-function': 'off' } },
);
