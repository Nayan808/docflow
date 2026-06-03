/** @type {import('jest').Config} */
const config = {
  preset: "ts-jest",
  testEnvironment: "node",
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },
  transform: {
    "^.+\\.tsx?$": ["ts-jest", { tsconfig: { module: "CommonJS", esModuleInterop: true } }],
  },
  transformIgnorePatterns: [
    "/node_modules/(?!(jose)/)"
  ],
  testMatch: ["**/__tests__/**/*.test.ts"],
  testTimeout: 15000,
};
module.exports = config;
