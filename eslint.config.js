import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'

// Oddiy apostrof bilan yozilgan oʻ/gʻ — U+02BB boʻlishi kerak (ui.md).
const ASCII_APOSTROPHE = "[oOgG]['‘’][a-zA-Z]"
const apostropheMessage = 'Oʻzbekcha matnda oʻ, gʻ — U+02BB; tutuq belgisi ʼ — U+02BC.'

export default tseslint.config(
  // `.claude/worktrees` — boshqa vazifalarning git worktreeʼlari: oʻz tsconfigʻi bor, bu yerda tekshirilmaydi.
  { ignores: ['dist', 'node_modules', 'coverage', '.claude/worktrees'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { ecmaVersion: 2023, globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'error',
      'no-console': ['error', { allow: ['warn', 'error'] }],
      'no-restricted-syntax': [
        'error',
        { selector: `JSXText[value=/${ASCII_APOSTROPHE}/]`, message: apostropheMessage },
        {
          selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
          message: 'XSS: ishlatilmaydi.',
        },
      ],
    },
  },
  {
    // Lugʻat fayllarida literal oʻ/gʻ tekshiriladi.
    files: ['src/i18n/uz.ts', 'src/i18n/ru.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        { selector: `Literal[value=/${ASCII_APOSTROPHE}/]`, message: apostropheMessage },
      ],
    },
  },
  {
    files: ['scripts/**/*.mjs', '.claude/**/*.mjs', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
)
