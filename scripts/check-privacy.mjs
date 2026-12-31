import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { findNumbers } from './privacy.mjs';

const files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
  encoding: 'utf8',
})
  .split('\0')
  .filter((file) => file && file !== 'package-lock.json' && existsSync(file));

const hits = files.flatMap((file) =>
  findNumbers(readFileSync(file, 'utf8')).map((line) => `${file}:${line}`),
);

if (hits.length > 0) {
  console.error(`Mögliche echte Ohrmarken oder Betriebsnummern:\n${hits.join('\n')}`);
  process.exit(1);
}
console.log(`Datenschutzprüfung: ${files.length} Dateien ohne Treffer.`);
