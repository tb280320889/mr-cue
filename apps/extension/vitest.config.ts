import { defineConfig } from 'vitest/config';
import { WxtVitest } from 'wxt/testing/vitest-plugin';

export default defineConfig(async () => {
  const plugins = await WxtVitest();

  return {
    plugins,
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
      setupFiles: ['src/tests/setup/vitest.setup.ts'],
      restoreMocks: true,
      clearMocks: true,
      reporters: ['default', 'json'],
      outputFile: {
        json: 'test-results/vitest-results.json'
      }
    }
  };
});
