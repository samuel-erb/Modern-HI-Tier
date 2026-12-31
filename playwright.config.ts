import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'dist-e2e/results',
  fullyParallel: true,
  reporter: 'line',
  // Without animations, otherwise contrast is measured while content fades in.
  use: { channel: 'chrome', actionTimeout: 5_000, contextOptions: { reducedMotion: 'reduce' } },
});
