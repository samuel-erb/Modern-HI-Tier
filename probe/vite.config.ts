import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';

// Feasibility probe from step 4 of the plan, separate from the app.
export default defineConfig({
  plugins: [
    react(),
    monkey({
      entry: 'probe/main.tsx',
      userscript: {
        name: 'HI-Tier neu: Machbarkeitsprobe',
        namespace: 'hi-tier-neu',
        description: 'Prüft Anzeige, Schriften, V.1-Abruf und REST-Login. Liest nur.',
        match: ['https://www3.hi-tier.de/HitCom/*', 'https://www3.hi-tier.de/HitTest/*'],
        'run-at': 'document-end',
        noframes: true,
      },
      scriptFile: 'hi-tier-probe.user.js',
    }),
  ],
  build: { emptyOutDir: false },
});
