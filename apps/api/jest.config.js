/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests'],
  setupFiles: ['<rootDir>/tests/setup/env.js'],
  testTimeout: 20000,
  clearMocks: true,
  // OneDrive "a petición" marca los archivos como reparse points y Node los ve como symlinks; sin esto Jest no encuentra tests.
  haste: { enableSymlinks: true },
  watchman: false,
  collectCoverageFrom: ['src/**/*.js', '!src/server.js', '!src/shared/swagger/**'],
  coverageReporters: ['text-summary', 'lcov', 'html'],
};
