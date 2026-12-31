import { expect, test } from 'vitest';
import html from '../fixtures/v1/herd.html?raw';
import { readHerd } from './herd';

test('reads the animals of the herd', () => {
  const herd = readHerd(new DOMParser().parseFromString(html, 'text/html'));
  expect(herd.length).toBeGreaterThan(3);
  expect(herd[0]).toEqual({
    earTag: 'DE 09 000 00001',
    born: '06.10.2024',
    sex: 'W',
    breed: 'XFF',
    mother: 'DE 09 000 00002',
    arrived: '21.07.2025',
    left: '',
    calvings: 0,
  });
  expect(herd[1]).not.toHaveProperty('calvings');
  expect(herd[3]).toMatchObject({ calvings: 2, lastCalving: '20.04.2026' });
});

test('reads the herd without calving data', () => {
  const herd = readHerd(new DOMParser().parseFromString(html.replace('Anzahl Kalbungen', 'Sonstiges'), 'text/html'));
  expect(herd[3]).toMatchObject({ earTag: 'DE 09 000 00007', sex: 'W' });
  expect(herd[3]).not.toHaveProperty('calvings');
});
