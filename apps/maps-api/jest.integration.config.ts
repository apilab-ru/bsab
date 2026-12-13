/** Tests with a real PostgreSQL database. They need TEST_DATABASE_URL. */
export default {
   displayName: 'maps-api-integration',
   preset: '../../jest.preset.js',
   globals: {
      'ts-jest': {
         tsconfig: '<rootDir>/tsconfig.spec.json',
      },
   },
   testEnvironment: 'node',
   testMatch: ['<rootDir>/integration/**/*.integration.ts'],
   setupFiles: ['<rootDir>/integration/env.ts'],
   transform: {
      '^.+\\.[tj]s$': 'ts-jest',
   },
   moduleFileExtensions: ['ts', 'js', 'html'],
   testTimeout: 30000,
};
