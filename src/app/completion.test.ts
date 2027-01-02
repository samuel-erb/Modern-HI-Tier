import { expect, test } from 'vitest';
import { complete, suggestAnimals } from './completion';

const among = ['DE 09 000 00021', 'DE 09 000 00210', 'DE 09 000 00005', 'AT 123456789'].map((tag) => ({ tag }));
const tags = (typed: string) => complete(typed, among).map(({ tag }) => tag);

test('finds parts of the ear tag, matching last digits first', () => {
  expect(tags('21')).toEqual(['DE 09 000 00021', 'DE 09 000 00210']);
  expect(tags('10')).toEqual(['DE 09 000 00210']);
  expect(tags('de 09 000 002')).toEqual(['DE 09 000 00210']);
  expect(tags('at')).toEqual(['AT 123456789']);
});

test('offers nothing without input, without a match or for a complete ear tag', () => {
  for (const typed of ['', '  ', '77', '0900000021', 'DE 09 000 00021']) expect(tags(typed)).toEqual([]);
});

test('describes the animals', () => {
  const animal = { earTag: 'DE 09 000 00005', born: '28.01.2024', breed: '', mother: '', arrived: '', left: '' };
  expect(suggestAnimals([{ ...animal, sex: 'W' }, { ...animal, sex: '', born: '' }]).map(({ detail }) => detail)).toEqual(['weiblich, geboren 28.01.2024', '']);
});
