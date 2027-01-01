import { afterEach, expect, test, vi } from 'vitest';
import herdVaccinations from '../fixtures/v1/herd-vaccinations-found.html?raw';
import noResults from '../fixtures/v1/test-results.html?raw';
import results from '../fixtures/v1/test-results-found.html?raw';
import noVaccinations from '../fixtures/v1/vaccinations.html?raw';
import vaccinations from '../fixtures/v1/vaccinations-found.html?raw';
import { daysAgo, germanDate } from './dates';
import { loadTestResults, readHerdVaccinations, readTestResults, readVaccinations } from './healthReports';

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

afterEach(() => vi.unstubAllGlobals());

test('reads test results of animals and of the herd', () => {
  const list = readTestResults(parse(results));
  expect(list[0]).toEqual({
    earTag: 'DE 09 000 00003', group: '', sampled: '21.04.2026', tested: '24.04.2026', disease: 'PTB', result: 'POS', material: 'TMI', method: 'GB',
  });
  expect(list[1]).toMatchObject({ earTag: '', group: 'Tank 1', result: 'NEG' });
});

test('reads vaccinations of animals and of the herd', () => {
  expect(readVaccinations(parse(vaccinations))[0]).toEqual({
    earTag: 'DE 09 000 00003', date: '16.10.2026', purpose: 'BTV', vaccine: 'T11', batch: '12',
  });
  expect(readHerdVaccinations(parse(herdVaccinations))).toEqual([
    { species: 'RIN', date: '01.10.2026', purpose: 'BTV', vaccine: 'T01', batch: '12', animals: '2' },
  ]);
});

test('an empty list is fine, a changed page is not', () => {
  expect(readTestResults(parse(noResults))).toEqual([]);
  expect(readVaccinations(parse(noVaccinations))).toEqual([]);
  expect(() => readTestResults(parse(results.replace('Ergebnis', 'Resultat')))).toThrow('list not found');
});

test('asks for the last year and forgets earlier searches', async () => {
  const bodies: URLSearchParams[] = [];
  const form = `<a href="logoff.asp">Abmelden</a><form action="meldunggen.asp?M=GES"><input type="text" name="txtAnzeigeBnr_XIP" value="09 000 000 0001">
    <input type="text" name="txtUntsLomVB" value="alt"><input type="text" name="txtAnzeigeDatVB" value="alt"><input type="radio" name="radAnzeigeGrenz" value="0">
    <input type="radio" name="radAnzeigeSort" value="4"><input type="radio" name="radAnzeigeUmf" value="0"><input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitTest/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    if (init?.body) bodies.push(new URLSearchParams(String(init.body)));
    return new Response(form + (init?.body ? noResults : ''));
  });
  expect(await loadTestResults('year')).toEqual([]);
  expect(Object.fromEntries(bodies[0]!)).toEqual({
    txtAnzeigeBnr_XIP: '09 000 000 0001', txtUntsLomVB: '', txtAnzeigeDatVB: `${germanDate(daysAgo(365))}-${germanDate(new Date())}`,
    radAnzeigeGrenz: '0', radAnzeigeSort: '4', radAnzeigeUmf: '0', cmdSubmit: 'Anzeigen',
  });
});
