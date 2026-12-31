import { expect, test } from 'vitest';
import { timeSpan } from './dates';

test.each([
  ['31.12.2026', '31.12.2026', '0 Tage'],
  ['30.12.2026', '31.12.2026', '1 Tag'],
  ['28.02.2026', '15.03.2026', '15 Tage'],
  ['30.11.2026', '31.12.2026', '1 Monat'],
  ['31.01.2026', '28.02.2026', '28 Tage'],
  ['01.02.2025', '31.12.2026', '22 Monate'],
  ['31.12.2024', '31.12.2026', '2 Jahre'],
  ['01.01.2025', '31.12.2026', '23 Monate'],
  ['15.11.2018', '31.12.2026', '8 Jahre, 1 Monat'],
  ['18.05.2014', '31.12.2026', '12 Jahre, 7 Monate'],
])('time from %s to %s', (from, to, expected) => expect(timeSpan(from, to)).toBe(expected));

test('no time without two dates in order', () => {
  expect(timeSpan('', '31.12.2026')).toBeUndefined();
  expect(timeSpan('unbekannt', '31.12.2026')).toBeUndefined();
  expect(timeSpan('01.01.2027', '31.12.2026')).toBeUndefined();
});
