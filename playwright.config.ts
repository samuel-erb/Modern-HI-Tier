import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'dist-e2e/results',
  fullyParallel: true,
  reporter: 'line',
  use: { channel: 'chrome', actionTimeout: 5_000 },
});
