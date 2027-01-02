import { expect, test } from 'vitest';
import html from '../fixtures/v1/animal.html?raw';
import calvings from '../fixtures/v1/calvings-found.html?raw';
import noCalvings from '../fixtures/v1/calvings.html?raw';
import { readAnimal, readCalvings } from './animal';

test('reads the life and the health status of an animal', () => {
  const animal = readAnimal(new DOMParser().parseFromString(html, 'text/html'));
  expect(animal).toMatchObject({ born: '06.10.2024', breed: 'XFF', sex: 'W' });
  expect(animal.life).toHaveLength(3);
  expect(animal.life[2]).toEqual({
    kind: 'ZUGANG',
    date: '21.07.2025',
    farm: '09 000 000 0001',
    severity: '0 (OK)',
    hint: 'Korrekte Ab- und Zugangsfolge.',
  });
  expect(animal.health[0]).toEqual({ disease: 'BHV1', code: 'N', codeSet: 'BHV1_EMI', since: '03.06.2025', tested: '03.06.2025', vaccinated: '' });
  expect(animal.health.length).toBeGreaterThan(5);
});

test('reads the calvings of a mother', () => {
  const read = (page: string) => readCalvings(new DOMParser().parseFromString(page, 'text/html'));
  expect(read(calvings)).toEqual([
    { calf: 'DE 09 000 00001', born: '06.10.2024', farm: '09 000 000 0001', breed: 'XFF', sex: 'W' },
    { calf: 'DE 09 000 00021', born: '12.09.2023', farm: '09 000 000 0001', breed: 'BV', sex: 'M' },
  ]);
  expect(read(noCalvings)).toEqual([]);
});
