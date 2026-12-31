import { expect, test } from 'vitest';
import formulare from '../../docs/v1/formulare.json';
import menuelinks from '../../docs/v1/menuelinks.json';
import { katalog } from './katalog';

const eintraegeFuer = (seite: string) =>
  katalog.filter((funktion) => funktion.seiten.includes(seite)).map((funktion) => funktion.id);

const doppelt = (werte: string[]) => werte.filter((wert, index) => werte.indexOf(wert) !== index);

test('jeder Menülink aus V.1 gehört zu genau einer Funktion', () => {
  const ziele = [...new Set(menuelinks.map((link) => link[2]!))];
  expect(ziele.length).toBeGreaterThan(100);
  expect(ziele.filter((ziel) => eintraegeFuer(ziel).length !== 1)).toEqual([]);
});

test('jede erfasste Formularseite gehört zu genau einer Funktion', () => {
  expect(formulare.length).toBe(107);
  expect(formulare.map((f) => f.seite).filter((seite) => eintraegeFuer(seite).length !== 1)).toEqual([]);
});

test('der Katalog enthält nur Seiten, die in V.1 gefunden wurden', () => {
  // pinlost.asp ist nur auf der Login-Seite verlinkt, nicht im Menü.
  const bekannt = new Set([...menuelinks.map((link) => link[2]), ...formulare.map((f) => f.seite), 'pinlost.asp']);
  expect(katalog.flatMap((f) => f.seiten).filter((seite) => !bekannt.has(seite))).toEqual([]);
});

test('Kennungen und Titel sind eindeutig', () => {
  expect(doppelt(katalog.map((f) => f.id))).toEqual([]);
  expect(doppelt(katalog.map((f) => f.titel))).toEqual([]);
});
