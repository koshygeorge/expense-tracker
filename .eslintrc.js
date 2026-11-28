module.exports = {
  root: true,
  parser: '@typescript-eslint/parser',
  plugins: ['@typescript-eslint', 'security'],
  extends: ['eslint:recommended', 'plugin:@typescript-eslint/recommended', 'plugin:security/recommended-legacy'],
  rules: {
    'no-console': ['error', { allow: ['warn'] }],
    'no-eval': 'error',
    '@typescript-eslint/no-explicit-any': 'error',
  },
  ignorePatterns: ['node_modules', 'android', 'ios'],
};
