module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint'],
  env: { node: true, jest: true, es2021: true },
  rules: {
    'no-dupe-keys': 'error',
    'no-unreachable': 'error',
    'no-fallthrough': 'error',
    'no-async-promise-executor': 'error',
    'no-unsafe-finally': 'error',
    '@typescript-eslint/no-duplicate-enum-values': 'error',
    '@typescript-eslint/no-misused-new': 'error',
    '@typescript-eslint/no-extra-non-null-assertion': 'error'
  }
};
