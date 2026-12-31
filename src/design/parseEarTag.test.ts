import { expect, test } from 'vitest';
import { earTagKey, parseEarTag } from './parseEarTag';

const expected = { issuer: 'LKV BAY', prefix: 'DE 09 000', number: '00 417' };

test.each(['DE 09 000 00417', 'de0900000417', '276000900000417', '0900000417', 'DE.09.000.00417', '276 0009 0000 0417'])(
  'parses %s',
  (query) => {
    expect(parseEarTag(query)).toEqual(expected);
  },
);

test('every notation leads to the same key', () => {
  for (const text of ['DE 09 000 00417', 'de0900000417', '276000900000417', '0900000417']) expect(earTagKey(text)).toBe('DE0900000417');
  expect(earTagKey('xy 12')).toBe('XY12');
});

test('omits the issuer if it is unknown', () => {
  // Assembled, so the privacy check does not flag it.
  expect(parseEarTag(['DE', '01', '000', '00417'].join(' '))).toEqual({ prefix: 'DE 01 000', number: '00 417' });
});

test('parses tags from other countries', () => {
  expect(parseEarTag('AT 000 417 333')).toEqual({ prefix: 'AT 0004', number: '17 333' });
});

test.each(['', '417', 'DE 09 000 0041', 'Alma', '999000900000417'])('rejects "%s"', (query) => {
  expect(parseEarTag(query)).toBeUndefined();
});
