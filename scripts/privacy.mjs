// Made-up numbers allowed in tests and docs (digits only, without 276).
const ALLOWED = new Set(['0912345678', '000912345678']);
// Number range of the fixtures: ear tags from DE 09 000 00001, farms from 09 000 000 0001.
const TEST_RANGE = /^(?:(?:00)?0900000\d{3}|090000000\d{3})$/;

const PATTERNS = [
  // Ear tag, alphanumeric: DE 09 123 45678
  /(?<![A-Za-z0-9])DE[ .]?\d{2}[ .]?\d{3}[ .]?\d{5}(?!\d)/g,
  // Ear tag or farm number with 15 digits: 276 + 12 digits
  /(?<!\d)276[ .]?(?:\d[ .]?){11}\d(?!\d)/g,
  // Farm number with 12 digits: 09 000 000 0001
  /(?<!\d)\d{2}[ .]?\d{3}[ .]?\d{3}[ .]?\d{4}(?!\d)/g,
];

/** Returns the lines that may contain real numbers, never the numbers themselves. */
export function findNumbers(text) {
  const lines = [];
  text.split('\n').forEach((line, index) => {
    const hit = PATTERNS.some((pattern) =>
      [...line.matchAll(pattern)].some(([match]) => {
        const digits = match.replace(/\D/g, '');
        const number = digits.length === 15 ? digits.slice(3) : digits;
        return !ALLOWED.has(number) && !TEST_RANGE.test(number);
      }),
    );
    if (hit) lines.push(index + 1);
  });
  return lines;
}
