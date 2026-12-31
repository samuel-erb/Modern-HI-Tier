import { expect, test } from 'vitest';

const files = import.meta.glob<string>('./v1/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function page(name: string): Document {
  const html = files[`./v1/${name}.html`];
  if (html === undefined) throw new Error(`Missing fixture: ${name}`);
  return new DOMParser().parseFromString(html, 'text/html');
}

const text = (name: string) => page(name).body.textContent ?? '';

/** Rows whose first cell starts with an ear tag. */
const animalRows = (name: string) =>
  [...page(name).querySelectorAll('tr')].filter((row) =>
    /^\s*DE \d{2} \d{3} \d{5}/.test(row.cells[0]?.textContent ?? ''),
  );

test.each([
  ['herd', 16],
  ['herd-health', 16],
  ['reports', 6],
  ['ear-tags-open', 5],
])('%s contains animal rows with %i columns', (name, columns) => {
  const rows = animalRows(name);
  expect(rows.length).toBeGreaterThan(3);
  expect(rows[0]?.cells.length).toBe(columns);
});

test.each([
  ['animal', 'Lebenslauf'],
  ['calvings', 'Keine Geburtsmeldungen'],
  ['reports-today', 'Keine Meldungen von heute'],
  ['issues', 'Keine Daten im angegebenen Bereich'],
  ['ear-tag-series', 'Serien-Von'],
  ['farm-details', 'Stammdaten, Typen'],
  ['deadlines', 'Originalfrist'],
  ['animal-details', 'Individuelle Tierdaten'],
  ['farm-status', 'BHV1-Betriebsstatus'],
  ['vaccinations', 'Keine Datensätze'],
  ['test-results', 'Keine Datensätze'],
  ['tam-usage-type', 'Keine Datensätze'],
  ['tam-herd', 'Keine Datensätze'],
  ['tam-usage', 'ABV-Meldung'],
  ['tam-metrics', 'Keine Daten für die angegebenen'],
  ['mortality', 'M-Faktor'],
  ['news', 'Neuigkeiten/Ankündigungen'],
])('%s contains "%s"', (name, expected) => {
  expect(text(name).replace(/\s+/g, ' ')).toContain(expected);
});

test.each([
  ['herd-date-error', 'Bitte geben Sie das Von-Datum'],
  ['animal-error', 'Die angegebene Ohrmarkennummer ist ungültig'],
  ['authorizations', 'Bitte geben Sie Suchkriterien'],
])('%s contains the error message', (name, message) => {
  expect(text(name)).toContain(message);
});
