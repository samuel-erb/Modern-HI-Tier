import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';
import { matches } from '../matches.ts';

// Feasibility probe from step 4 of the plan, separate from the app.
export default defineConfig({
  plugins: [
    react(),
    monkey({
      entry: 'probe/main.tsx',
      userscript: {
        name: 'Modern-HI-Tier: Machbarkeitsprobe',
        namespace: 'hi-tier-neu',
        description: 'Prüft Anzeige, Schriften, V.1-Abruf und REST-Login. Liest nur.',
        match: matches,
        'run-at': 'document-end',
        noframes: true,
      },
      scriptFile: 'hi-tier-probe.user.js',
    }),
  ],
  build: { emptyOutDir: false },
});
