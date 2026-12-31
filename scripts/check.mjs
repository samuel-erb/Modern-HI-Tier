// Runs all checks. Those that do not depend on each other run at the same time, the browser tests need both builds.
import { spawn } from 'node:child_process';

const run = (command) =>
  new Promise((resolve) => {
    let output = '';
    const child = spawn(command, { shell: true, env: { ...process.env, FORCE_COLOR: '0' } });
    child.stdout.on('data', (data) => (output += data));
    child.stderr.on('data', (data) => (output += data));
    child.on('close', (code) => {
      console.log(`\n${code === 0 ? 'ok' : 'FAILED'}: ${command}\n${output.trim()}`);
      resolve(code === 0);
    });
  });

const all = async (...commands) => (await Promise.all(commands.map(run))).every(Boolean);

const browserTests = async () =>
  (await all('vite build --logLevel warn', 'vite build --logLevel warn --config e2e/samples/vite.config.ts')) && run('playwright test');

const results = await Promise.all([all('tsc --noEmit', 'vitest run', 'node scripts/check-privacy.mjs'), browserTests()]);
process.exitCode = results.every(Boolean) ? 0 : 1;
