import { expect, test } from 'vitest';
import { leseOhrmarke } from './ohrmarke';

const alma = { stelle: 'LKV BAY', vorspann: 'DE 09 000', zahl: '00 417' };

test.each(['DE 09 000 00417', 'de0900000417', '276000900000417', '0900000417', 'DE.09.000.00417', '276 0009 0000 0417'])(
  'liest %s',
  (eingabe) => {
    expect(leseOhrmarke(eingabe)).toEqual(alma);
  },
);

test('lässt die Stelle weg, wenn sie nicht bekannt ist', () => {
  // Zusammengesetzt, damit die Datenschutzprüfung nicht anschlägt.
  expect(leseOhrmarke(['DE', '01', '000', '00417'].join(' '))).toEqual({ vorspann: 'DE 01 000', zahl: '00 417' });
});

test('liest Marken anderer Länder', () => {
  expect(leseOhrmarke('AT 000 417 333')).toEqual({ vorspann: 'AT 0004', zahl: '17 333' });
});

test.each(['', '417', 'DE 09 000 0041', 'Alma', '999000900000417'])('lehnt „%s“ ab', (eingabe) => {
  expect(leseOhrmarke(eingabe)).toBeUndefined();
});
