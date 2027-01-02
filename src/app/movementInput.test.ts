import { expect, test } from 'vitest';
import type { Animal } from '../data/herd';
import { type Draft, findErrors, findWarning, movementHash, readMovementHash, resolveTag } from './movementInput';

const animal = (earTag: string): Animal => ({ earTag, born: '', sex: 'W', breed: 'FL', mother: '', arrived: '10.12.2026', left: '' });
const HERD = [animal('DE 09 000 00417'), animal('DE 09 000 00517')];
const DRAFT: Draft = { direction: 'departure', tags: ['DE 09 000 00417'], date: '31.12.2026', partner: '' };

test.each([
  ['417', { tag: 'DE 09 000 00417' }],
  ['276000900000517', { tag: 'DE 09 000 00517' }],
  ['DE 417', { tag: 'DE 09 000 00417' }],
  ['AT 417', { error: 'Kein Tier in deinem Bestand endet so. Gib die ganze Ohrmarke ein.' }],
  ['17', { error: '2 Tiere enden so. Gib mehr Ziffern ein.' }],
])('resolves %s', (input, expected) => expect(resolveTag(input, HERD)).toEqual(expected));

test('refuses unknown and unreadable tags', () => {
  for (const input of ['999', '7', 'Alma', 'x17']) expect(resolveTag(input, HERD)).toHaveProperty('error');
});

test('finds errors and warnings before sending', () => {
  const today = '31.12.2026';
  expect(findErrors(DRAFT, today)).toEqual({});
  expect(findErrors({ ...DRAFT, tags: [], date: '01.01.2027', partner: '12' }, today)).toEqual({
    tags: expect.any(String),
    date: expect.stringContaining('Zukunft'),
    partner: expect.any(String),
  });
  expect(findWarning('DE 09 000 00417', DRAFT, HERD)).toBeUndefined();
  expect(findWarning('DE 09 000 00417', { ...DRAFT, date: '01.12.2026' }, HERD)).toContain('erst am');
  expect(findWarning('DE 09 000 00001', DRAFT, HERD)).toContain('nicht in deinem Bestand');
  expect(findWarning('DE 09 000 00417', { ...DRAFT, direction: 'arrival' }, HERD)).toContain('schon');
});

test('the address keeps direction and animals', () => {
  const hash = movementHash('departure', ['DE 09 000 00417', '276000900000517']);
  expect(hash).toBe('#/melden/abgang/DE0900000417+DE0900000517');
  expect(readMovementHash(hash)).toEqual({ direction: 'departure', tags: ['DE 09 000 00417', 'DE 09 000 00517'] });
  expect(readMovementHash('#/melden/zugang')).toEqual({ direction: 'arrival', tags: [] });
  expect(readMovementHash('#/melden')).toBeUndefined();
});
