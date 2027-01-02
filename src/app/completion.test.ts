import { expect, test } from 'vitest';
import { complete, joinTag, splitTag, suggestAnimals } from './completion';

const among = ['DE 09 000 00021', 'DE 09 000 00210', 'DE 09 000 00005', 'AT 123456789'].map((tag) => ({ tag }));
const tags = (typed: string) => complete(typed, among).map(({ tag }) => tag);

test('finds parts of the ear tag, matching last digits first', () => {
  expect(tags('21')).toEqual(['DE 09 000 00021', 'DE 09 000 00210']);
  expect(tags('10')).toEqual(['DE 09 000 00210']);
  expect(tags('de 09 000 002')).toEqual(['DE 09 000 00210']);
  expect(tags('AT 789')).toEqual(['AT 123456789']);
  expect(tags('AT 12345678')).toEqual(['AT 123456789']);
  expect(tags('AT 21')).toEqual([]);
});

test('offers nothing without input, without a match or for a complete ear tag', () => {
  for (const typed of ['', '  ', 'AT ', 'AT 123456789', '77', '0900000021', 'DE 09 000 00021']) expect(tags(typed)).toEqual([]);
});

test('describes the animals', () => {
  const animal = { earTag: 'DE 09 000 00005', born: '28.01.2024', breed: '', mother: '', arrived: '', left: '' };
  expect(suggestAnimals([{ ...animal, sex: 'W' }, { ...animal, sex: '', born: '' }]).map(({ detail }) => detail)).toEqual(['weiblich, geboren 28.01.2024', '']);
});

test('country and digits are separate inputs for one ear tag', () => {
  expect(splitTag('DE 09 000 00021')).toEqual({ country: 'DE', digits: '09 000 00021' });
  expect(splitTag('21')).toEqual({ country: 'DE', digits: '21' });
  expect(splitTag('AT ')).toEqual({ country: 'AT', digits: '' });
  expect(joinTag('DE', '21')).toBe('21');
  expect(joinTag('AT', '789')).toBe('AT 789');
  // Pasted with a country
  expect(joinTag('AT', 'DE 09 000 00021')).toBe('DE 09 000 00021');
  expect(joinTag('DE', '276000900000021')).toBe('DE 09 000 00021');
});
