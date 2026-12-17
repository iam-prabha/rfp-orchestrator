/** @type {import('ts-jest').JestConfigWithTsJest} */
module.exports = {
  testEnvironment: 'node',
  roots: ['<rootDir>/tests/unit'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/apps/web/src/$1',
    '^@web/(.*)$': '<rootDir>/apps/web/$1',
    '^@repo/shared$': '<rootDir>/packages/shared/src/index.ts',
    '^@repo/shared/(.*)$': '<rootDir>/packages/shared/src/$1',
    '^@repo/retrieval$': '<rootDir>/packages/retrieval/src/index.ts',
    '^@repo/retrieval/(.*)$': '<rootDir>/packages/retrieval/src/$1',
    '^@repo/drafting$': '<rootDir>/packages/drafting/src/index.ts',
    '^@repo/drafting/(.*)$': '<rootDir>/packages/drafting/src/$1',
    '^@repo/ingestion$': '<rootDir>/packages/ingestion/src/index.ts',
    '^@repo/ingestion/(.*)$': '<rootDir>/packages/ingestion/src/$1',
    '^@repo/orchestrator$': '<rootDir>/packages/orchestrator/src/index.ts',
    '^@repo/orchestrator/(.*)$': '<rootDir>/packages/orchestrator/src/$1',
  },
  transform: {
    '^.+\\.(ts|tsx)$': [
      'ts-jest',
      {
        tsconfig: {
          jsx: 'react-jsx',
          esModuleInterop: true,
          allowSyntheticDefaultImports: true,
          resolveJsonModule: true,
          module: 'commonjs',
          moduleResolution: 'node',
          target: 'es2022',
          lib: ['es2022', 'dom', 'dom.iterable'],
          skipLibCheck: true,
          strict: true,
        },
      },
    ],
  },
};
