import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import monkey from 'vite-plugin-monkey';
import { asciiOnly } from './asciiOnly.ts';
import { matches } from './matches.ts';

const RELEASE = 'https://github.com/samuel-erb/Modern-HI-Tier/releases/latest/download/hi-tier.user.js';

export default defineConfig({
  // Keeps the separately built probe next to the app.
  build: { emptyOutDir: false },
  plugins: [
    react(),
    monkey({
      entry: 'src/main.tsx',
      userscript: {
        name: 'Modern-HI-Tier',
        namespace: 'hi-tier-neu',
        description: 'Neue App zum HI-Tier-Meldeprogramm, inoffiziell',
        // Of the public pages only the home page, which leads to the sign-in
        match: [...matches, 'https://www.hi-tier.de/', 'https://www.hi-tier.de/?*', 'https://www.hi-tier.de/default.htm*'],
        homepageURL: 'https://github.com/samuel-erb/Modern-HI-Tier',
        updateURL: RELEASE,
        downloadURL: RELEASE,
        'run-at': 'document-end',
        // Script storage is shared by all HI-Tier servers, browser storage is not.
        grant: ['GM.getValue', 'GM.setValue'],
        noframes: true,
      },
      scriptFile: 'hi-tier.user.js',
    }),
    asciiOnly('dist/hi-tier.user.js'),
  ],
});
