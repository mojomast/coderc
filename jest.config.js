/** @type {import('jest').Config} */
module.exports = {
  projects: [
    '<rootDir>/apps/backend/jest.config.js',
    '<rootDir>/apps/frontend/jest.config.js',
    '<rootDir>/packages/simulator/jest.config.js',
  ],
  coverageDirectory: '<rootDir>/coverage',
  collectCoverageFrom: [
    'apps/**/src/**/*.{ts,tsx}',
    'packages/**/src/**/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/node_modules/**',
    '!**/__tests__/**',
  ],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
      statements: 70,
    },
  },
};
