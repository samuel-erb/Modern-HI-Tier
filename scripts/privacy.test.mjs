import { expect, test } from 'vitest';
import { findNumbers } from './privacy.mjs';

// Zusammengesetzt, damit die Prüfung nicht in dieser Datei selbst anschlägt.
const lom = ['98', '765', '43210'];
const bnr = ['98', '765', '432', '1098'];

test.each([
  ['Ohrmarke mit Leerzeichen', `DE ${lom.join(' ')}`],
  ['Ohrmarke ohne Leerzeichen', `DE${lom.join('')}`],
  ['Ohrmarke 15-stellig', `27600${lom.join('')}`],
  ['Betriebsnummer mit Leerzeichen', bnr.join(' ')],
  ['Betriebsnummer 15-stellig', `276${bnr.join('')}`],
  ['Betriebsnummer in Adresse', `txtAnzeigeBnr12=276${bnr.join('')}&x=1`],
])('findet: %s', (_name, value) => {
  expect(findNumbers(`eins\n${value}`)).toEqual([2]);
});

test('erlaubt erfundene Nummern und normale Texte', () => {
  expect(findNumbers('DE 09 123 45678, 276000912345678, 09 000 000 0001, 31.12.2026')).toEqual([]);
  expect(findNumbers('DE 09 000 00042, 276000900000042, 09 000 000 0107')).toEqual([]);
});
