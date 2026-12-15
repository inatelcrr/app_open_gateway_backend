import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    // Lint only TypeScript source. Compiled layer/lambda artifacts (.js/.d.ts),
    // dependencies and the CDK synth output are not source and must be skipped.
    ignores: [
      'node_modules/**',
      'cdk.out/**',
      '**/*.js',
      '**/*.d.ts',
    ],
  },
  {
    files: ['**/*.ts'],
    languageOptions: {
      parser: tseslint.parser,
    },
    rules: {
      curly: ['error', 'all'],
    },
  },
);
