import { expect, test } from 'vitest';
import { readRules } from './rules';

test('reads what the numbers of the checks mean', () => {
  const heading = ['Plausi.Nr', 'Meldung', 'Art', 'Schwere', 'Stand', 'Prüfung', 'Fehlertext', 'Beschreibung'];
  const row = ['9026', 'TOD', '5 (POS)', '3 (FE)', '23.08.2007', '', 'Es fehlt die Zugangsmeldung.', 'AB'];
  const html = [heading, row].map((cells) => `<tr>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`).join('');
  const page = new DOMParser().parseFromString(`<table>${html}</table>`, 'text/html');
  expect(readRules(page)).toEqual(new Map([['9026', 'Es fehlt die Zugangsmeldung.']]));
});
