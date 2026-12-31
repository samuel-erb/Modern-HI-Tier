import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';
import { matches } from './matches.ts';

export default defineConfig({
  plugins: [
    react(),
    monkey({
      entry: 'src/main.tsx',
      userscript: {
        name: 'HI-Tier neu',
        namespace: 'hi-tier-neu',
        description: 'Neue Oberfläche für das HI-Tier-Meldeprogramm',
        match: matches,
        'run-at': 'document-end',
        noframes: true,
      },
      scriptFile: 'hi-tier.user.js',
    }),
  ],
});
