import { readFileSync, writeFileSync } from 'node:fs';
import type { Plugin } from 'vite';

const escape = (text: string) =>
  text.replace(/[^\x00-\x7f]/g, (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, '0')}`);

/**
 * Escapes umlauts in the finished userscript. Script managers guess the charset if the server sends none,
 * so a script with UTF-8 text can end up garbled. The header must be ASCII already, escapes do not work there.
 */
export const asciiOnly = (file: string): Plugin => ({
  name: 'ascii-only',
  enforce: 'post',
  writeBundle: {
    order: 'post',
    sequential: true,
    handler() {
      writeFileSync(file, escape(readFileSync(file, 'utf8')));
    },
  },
});
