import { expect, test } from 'vitest';

const dateien = import.meta.glob<string>('./v1/*.html', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function seite(name: string): Document {
  const html = dateien[`./v1/${name}.html`];
  if (html === undefined) throw new Error(`Testdaten fehlen: ${name}`);
  return new DOMParser().parseFromString(html, 'text/html');
}

const text = (name: string) => seite(name).body.textContent ?? '';

/** Zeilen, deren erste Zelle mit einer Ohrmarke beginnt. */
const tierzeilen = (name: string) =>
  [...seite(name).querySelectorAll('tr')].filter((zeile) =>
    /^\s*DE \d{2} \d{3} \d{5}/.test(zeile.cells[0]?.textContent ?? ''),
  );

test.each([
  ['bestand', 14],
  ['bestand-gesundheit', 16],
  ['meldungen', 6],
  ['ohrmarken-offen', 5],
])('%s enthält Tierzeilen mit %i Spalten', (name, spalten) => {
  const zeilen = tierzeilen(name);
  expect(zeilen.length).toBeGreaterThan(3);
  expect(zeilen[0]?.cells.length).toBe(spalten);
});

test.each([
  ['einzeltier', 'Lebenslauf'],
  ['kalbungen', 'Keine Geburtsmeldungen'],
  ['meldungen-heute', 'Keine Meldungen von heute'],
  ['vorgaenge', 'Keine Daten im angegebenen Bereich'],
  ['ohrmarken-serien', 'Serien-Von'],
  ['betriebsdaten', 'Stammdaten, Typen'],
  ['meldefristen', 'Originalfrist'],
  ['tierdaten', 'Individuelle Tierdaten'],
  ['betriebsstatus', 'BHV1-Betriebsstatus'],
  ['impfungen', 'Keine Datensätze'],
  ['untersuchungsergebnisse', 'Keine Datensätze'],
  ['tam-nutzungsart', 'Keine Datensätze'],
  ['tam-bestand', 'Keine Datensätze'],
  ['tam-verwendung', 'ABV-Meldung'],
  ['tam-kennzahlen', 'Keine Daten für die angegebenen'],
  ['mortalitaet', 'M-Faktor'],
  ['neuigkeiten', 'Neuigkeiten/Ankündigungen'],
])('%s enthält "%s"', (name, erwartet) => {
  expect(text(name).replace(/\s+/g, ' ')).toContain(erwartet);
});

test.each([
  ['bestand-datumsfehler', 'Bitte geben Sie das Von-Datum'],
  ['einzeltier-fehler', 'Die angegebene Ohrmarkennummer ist ungültig'],
  ['vollmachten', 'Bitte geben Sie Suchkriterien'],
])('%s enthält die Fehlermeldung', (name, meldung) => {
  expect(text(name)).toContain(meldung);
});
