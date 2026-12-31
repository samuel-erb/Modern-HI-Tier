import { expect, test } from 'vitest';
import { findNumbers } from './privacy.mjs';

// Assembled, so the check does not flag this file itself.
const lom = ['98', '765', '43210'];
const bnr = ['98', '765', '432', '1098'];

test.each([
  ['ear tag with spaces', `DE ${lom.join(' ')}`],
  ['ear tag without spaces', `DE${lom.join('')}`],
  ['ear tag with 15 digits', `27600${lom.join('')}`],
  ['farm number with spaces', bnr.join(' ')],
  ['farm number with 15 digits', `276${bnr.join('')}`],
  ['farm number in a URL', `txtAnzeigeBnr12=276${bnr.join('')}&x=1`],
])('finds: %s', (_name, value) => {
  expect(findNumbers(`eins\n${value}`)).toEqual([2]);
});

test('allows made-up numbers and regular text', () => {
  expect(findNumbers('DE 09 123 45678, 276000912345678, 09 000 000 0001, 31.12.2026')).toEqual([]);
  expect(findNumbers('DE 09 000 00042, 276000900000042, 09 000 000 0107')).toEqual([]);
});
