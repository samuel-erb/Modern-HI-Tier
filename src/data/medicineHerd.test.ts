import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { proposalPage, type Row } from '../fixtures/medicineHerd';
import { acceptHerdProposal, isStored, loadHerdProposal, readHerdProposal } from './medicineHerd';

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');
/** Calves and dairy cows: proposed and stored */
let start: Row = ['01.07.2026', 6, '-', 24, '-'];
let changes: Row[] = [];
let action = 'bleibt unverändert';
let refuses = false;
let saves = 0;
const page = () => proposalPage(start, changes, action);
/** What is stored now equals the proposal. */
const store = (row: Row) => row.map((cell, i) => (i > 0 && i % 2 === 0 ? row[i - 1]! : cell));

beforeEach(() => {
  start = ['01.07.2026', 6, '-', 24, '-'];
  changes = [['15.08.2026', 2, '-', '', '-', '', '-', 1, '-']];
  action = 'bleibt unverändert';
  refuses = false;
  saves = 0;
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitTest/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    if (new URLSearchParams(String(init?.body ?? '')).get('cmdSubmit')?.endsWith('Speichern')) {
      saves += 1;
      if (!refuses) [start, changes] = [store(start), changes.map(store)];
    }
    return new Response(Uint8Array.from(page(), (char) => char.charCodeAt(0)));
  });
});
afterEach(() => vi.unstubAllGlobals());

test('reads the proposal next to what is stored', async () => {
  expect(await loadHerdProposal('262')).toEqual({
    date: '01.07.2026',
    changesUsageTypes: false,
    herds: [
      {
        usageType: 'Kälber zugeg.',
        start: { proposed: '6', stored: '' },
        changes: [{ date: '15.08.2026', arrived: { proposed: '2', stored: '' }, left: { proposed: '', stored: '' } }],
      },
      {
        usageType: 'Milchkühe',
        start: { proposed: '24', stored: '' },
        changes: [{ date: '15.08.2026', arrived: { proposed: '', stored: '' }, left: { proposed: '1', stored: '' } }],
      },
    ],
  });
});

test('refuses to guess if the page has changed', () => {
  expect(() => readHerdProposal(parse(page().replace('Stichtag', 'Tag')))).toThrow('table not found');
  expect(() => readHerdProposal(parse(page().replace('Bestandszugang', 'Abgang')))).toThrow('headings changed');
  changes = [['15.08.2026', 'x', '-', '', '-', '', '-', 1, '-']];
  expect(() => readHerdProposal(parse(page()))).toThrow('not a number');
  changes = [['15.08.2026', 2, '-']];
  expect(() => readHerdProposal(parse(page()))).toThrow('rows changed');
});

test('stores the proposal once', async () => {
  const seen = await loadHerdProposal('262');
  expect(isStored(seen)).toBe(false);
  await acceptHerdProposal('262', seen);
  const after = await loadHerdProposal('262');
  expect(isStored(after)).toBe(true);
  await acceptHerdProposal('262', after);
  expect(saves).toBe(1);
});

test('stores nothing the user has not seen or decided', async () => {
  const seen = await loadHerdProposal('262');
  start = ['01.07.2026', 7, '-', 24, '-'];
  await expect(acceptHerdProposal('262', seen)).rejects.toMatchObject({ kind: 'rejected' });
  action = 'wird neu gemeldet';
  await expect(acceptHerdProposal('262', await loadHerdProposal('262'))).rejects.toMatchObject({ kind: 'unexpected' });
  expect(saves).toBe(0);
});

test('notices if HI-Tier did not store it', async () => {
  refuses = true;
  await expect(acceptHerdProposal('262', await loadHerdProposal('262'))).rejects.toMatchObject({ kind: 'rejected' });
});
