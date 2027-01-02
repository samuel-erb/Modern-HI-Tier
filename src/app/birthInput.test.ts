import { expect, test } from 'vitest';
import type { Animal } from '../data/herd';
import { type BirthDraft, birthHash, findBirthErrors, findBirthWarnings, likelyMothers, readBirthHash } from './birthInput';

const DRAFT: BirthDraft = {
  calf: 'DE 09 000 00021', mother: 'DE 09 000 00001', date: '30.12.2026', sex: 'W', breed: 'FL',
  litter: 'Nein', downer: false, umbilicalHernia: false, retainedPlacenta: false, course: '', whereabouts: '', embryoTransfer: false,
};
const animal = (earTag: string, sex: string): Animal => ({ earTag, sex, born: '', breed: '', mother: '', arrived: '', left: '' });

test('finds what is missing or contradictory', () => {
  expect(findBirthErrors(DRAFT, '31.12.2026')).toEqual({});
  expect(Object.keys(findBirthErrors({ ...DRAFT, sex: '', litter: '', breed: '', date: '01.01.2027', calf: '276000900000001' }, '31.12.2026')).sort()).toEqual(['breed', 'calf', 'date', 'litter', 'sex']);
});

test('warns about mother and calf', () => {
  expect(findBirthWarnings(DRAFT, [animal(DRAFT.mother, 'W')])).toEqual([]);
  expect(findBirthWarnings(DRAFT, [animal(DRAFT.mother, 'M')])).toEqual(['Die Mutter ist als männlich gemeldet.']);
  expect(findBirthWarnings(DRAFT, [animal(DRAFT.calf, 'W')])).toHaveLength(2);
});

test('the address can name the mother', () => {
  expect(readBirthHash(birthHash('DE 09 000 00001'))).toEqual({ mother: 'DE 09 000 00001' });
  expect(readBirthHash(birthHash())).toEqual({ mother: '' });
  expect(readBirthHash('#/melden/abgang')).toBeUndefined();
});

test('suggests the cows that have not calved for the longest time', () => {
  const cow = (number: string, lastCalving?: string, sex = 'W') => ({ ...animal(`DE 09 000 ${number}`, sex), ...(lastCalving ? { lastCalving } : {}) });
  const herd = [cow('00001', '20.01.2026'), cow('00002', '03.12.2025'), cow('00003'), cow('00004', '01.10.2026'), cow('00012', '15.05.2024')];
  const suggest = (typed: string) => likelyMothers(herd, typed, '31.12.2026').map(({ earTag }) => earTag.slice(-5));
  expect(suggest('')).toEqual(['00012', '00002', '00001']);
  expect(suggest('2')).toEqual(['00012', '00002']);
  // Calved on 01.10.2026, so possible again from the end of June.
  expect(likelyMothers(herd, '4', '01.07.2027')).toHaveLength(1);
  expect(likelyMothers(herd, '4', '')).toHaveLength(1);
});
