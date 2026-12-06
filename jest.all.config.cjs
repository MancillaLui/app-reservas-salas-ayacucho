module.exports = {
  ...require('./jest.integration.config.cjs'),
  testMatch: ['<rootDir>/tests/unit/**/*.test.ts','<rootDir>/tests/integration/**/*.test.ts'],
  collectCoverageFrom: [...require('./jest.config.cjs').collectCoverageFrom,'src/app/api/v1/**/*.ts','src/servidor/documentacion/openapi.ts'],
  coverageDirectory:'coverage/complete',
  coverageReporters:['text','lcov','json-summary','json'],
  coverageThreshold:{global:{lines:90,statements:90,functions:85,branches:80}}
};
