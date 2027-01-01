import { expect, test } from 'vitest';
import type { Animal } from '../data/herd';
import { present } from '../data/herd';
import { type Filter, select, toCsv } from './herdList';

const animal = (earTag: string, born: string, sex: string, left = ''): Animal => ({ earTag, born, sex, breed: 'FL', mother: '', arrived: born, left });
const HERD = [
  animal('DE 09 000 00002', '01.12.2024', 'W'),
  animal('DE 09 000 00001', '02.01.2025', 'M'),
  animal('DE 09 000 00003', '03.01.2023', 'W', '31.12.2026'),
  animal('DE 09 000 00002', '01.12.2024', 'W'),
];
const ALL: Filter = { query: '', sex: '', breed: '', order: 'earTag' };
const tails = (animals: Animal[]) => animals.map(({ earTag }) => earTag.at(-1)).join('');

test('counts each present animal once', () => expect(tails(present(HERD))).toBe('21'));

test.each([
  [{ query: '00001' }, '1'],
  [{ query: 'DE 09 000 00002' }, '2'],
  [{ query: '276 000900000002' }, '2'],
  [{ sex: 'W' as const }, '2'],
  [{ breed: 'LIM' }, ''],
  [{ order: 'youngest' as const }, '12'],
  [{ order: 'oldest' as const }, '21'],
])('filter %o', (filter, expected) => expect(tails(select(present(HERD), { ...ALL, ...filter }))).toBe(expected));

test('exports a CSV file', () => {
  const csv = toCsv([HERD[0]!], () => 'Fleck"vieh');
  expect(csv.split('\r\n')[1]).toBe('"DE 09 000 00002";"01.12.2024";"W";"FL";"Fleck""vieh";"";"01.12.2024";"";""');
});

test('sorts by the last calving, animals without one come last', () => {
  const herd = [
    animal('DE 09 000 00001', '01.01.2020', 'M'),
    { ...animal('DE 09 000 00002', '01.01.2020', 'W'), lastCalving: '20.04.2026' },
    { ...animal('DE 09 000 00003', '01.01.2020', 'W'), lastCalving: '03.12.2025' },
  ];
  expect(tails(select(herd, { ...ALL, order: 'calvedLast' }))).toBe('231');
  expect(tails(select(herd, { ...ALL, order: 'calvedFirst' }))).toBe('321');
});
