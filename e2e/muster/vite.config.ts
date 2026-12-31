import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    outDir: 'dist-e2e',
    lib: { entry: 'e2e/muster/main.tsx', formats: ['iife'], name: 'muster', fileName: () => 'muster.js' },
  },
});
