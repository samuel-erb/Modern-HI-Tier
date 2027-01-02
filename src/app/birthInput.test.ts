import { expect, test } from 'vitest';
import type { Animal } from '../data/herd';
import { type BirthDraft, birthHash, findBirthErrors, findBirthWarnings, possibleMothers, readBirthHash } from './birthInput';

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

test('offers every female old enough to calve, the longest wait first', () => {
  const female = (number: string, born: string, lastCalving?: string) => ({ ...animal(`DE 09 000 ${number}`, 'W'), born, ...(lastCalving ? { lastCalving } : {}) });
  const herd = [
    female('00001', '01.01.2020', '20.01.2026'),
    female('00002', '01.01.2020', '01.12.2026'),
    female('00003', '01.01.2020', '15.05.2024'),
    female('00004', '30.06.2025'),
    female('00005', '01.07.2025'),
    female('00006', '01.03.2024'),
    { ...animal('DE 09 000 00007', 'M'), born: '01.01.2020' },
  ];
  const offer = (date: string, minimumAge = 18) => Object.values(possibleMothers(herd, date, minimumAge)).map((group) => group.map(({ earTag }) => earTag.slice(-1)).join(''));
  expect(offer('30.12.2026')).toEqual(['312', '64']);
  expect(offer('01.01.2027')).toEqual(['312', '645']);
  expect(offer('01.01.2027', 24)).toEqual(['312', '6']);
});
