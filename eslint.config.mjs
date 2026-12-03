import stylistic from '@stylistic/eslint-plugin'
import tseslint from 'typescript-eslint'
import vueParser from 'vue-eslint-parser'

/**
 * Enkel regels voor witregels: de code ademt, zonder dat de rest van de opmaak verandert.
 * `pnpm lint:fix` zet ze overal juist.
 */
const spacing = {
  '@stylistic/padding-line-between-statements': [
    'error',

    // Na de imports een lege regel.
    { blankLine: 'always', prev: 'import', next: '*' },
    { blankLine: 'any', prev: 'import', next: 'import' },

    // Na een groep declaraties een lege regel; declaraties onder elkaar mogen samen blijven.
    { blankLine: 'always', prev: ['const', 'let', 'var'], next: '*' },
    { blankLine: 'any', prev: ['const', 'let', 'var'], next: ['const', 'let', 'var'] },

    // Rond blokken over meerdere regels (if, for, functies, try…) een lege regel.
    { blankLine: 'always', prev: '*', next: 'multiline-block-like' },
    { blankLine: 'always', prev: 'multiline-block-like', next: '*' },
    { blankLine: 'always', prev: '*', next: ['multiline-const', 'multiline-let', 'multiline-expression'] },
    { blankLine: 'always', prev: ['multiline-const', 'multiline-let', 'multiline-expression'], next: '*' },

    // Rond functies en exports een lege regel.
    { blankLine: 'always', prev: '*', next: ['function', 'export', 'class'] },
    { blankLine: 'always', prev: ['function', 'class'], next: '*' },

    // Voor een return (behalve als het de enige regel in het blok is) een lege regel.
    { blankLine: 'always', prev: '*', next: 'return' },
  ],

  // Een lege regel vóór een commentaarregel, behalve bovenaan een blok, object of lijst.
  '@stylistic/lines-around-comment': ['error', {
    beforeLineComment: true,
    allowBlockStart: true,
    allowObjectStart: true,
    allowArrayStart: true,
    allowClassStart: true,
    ignorePattern: '^\\s*(eslint|@ts-|prettier)',
  }],
  '@stylistic/lines-between-class-members': ['error', 'always', { exceptAfterSingleLine: true }],
  '@stylistic/no-multiple-empty-lines': ['error', { max: 1, maxBOF: 0, maxEOF: 0 }],
  '@stylistic/padded-blocks': ['error', 'never'],
}

export default [
  { ignores: ['.nuxt/**', '.output/**', 'node_modules/**', 'dist/**', 'public/**'] },
  {
    files: ['**/*.ts', '**/*.mjs'],
    languageOptions: { parser: tseslint.parser },
    plugins: { '@stylistic': stylistic, '@typescript-eslint': tseslint.plugin },
    rules: spacing,
  },
  {
    files: ['**/*.vue'],
    languageOptions: { parser: vueParser, parserOptions: { parser: tseslint.parser, extraFileExtensions: ['.vue'] } },
    plugins: { '@stylistic': stylistic, '@typescript-eslint': tseslint.plugin },
    rules: spacing,
  },
]
