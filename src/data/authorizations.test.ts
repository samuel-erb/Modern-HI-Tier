import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import html from '../fixtures/v1/authorizations-found.html?raw';
import { type Authorization, grantAuthorization, readAuthorizations, revokeAuthorization } from './authorizations';

const VET: Authorization = { number: '276090000000002', type: '11', from: '03.11.2025', until: '', name: '' };
const EMPTY = `${html.slice(0, html.indexOf('<div class="fehlerliste">'))}<div class="fehlerliste"><strong><span>1 Hinweis</span>:</strong><br><div><span>•</span><span>Keine Vollmachten für die angegebenen Suchwerte gefunden oder keine Kompetenz zur Anzeige!</span></div></div>`;
const REFUSED = EMPTY.replace('1 Hinweis', '1 Fehler').replace(/Keine Vollmachten[^<]*/, 'Die Betriebsnummer ist ungültig.');

/** Buttons pressed, in order */
let sent: URLSearchParams[] = [];
let stored = true;
let refuse = false;
let lost = false;

beforeEach(() => {
  [sent, stored, refuse, lost] = [[], true, false, false];
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitTest/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    const body = new URLSearchParams(String(init?.body ?? ''));
    if (init?.body) sent.push(body);
    if (!refuse && body.has('cmdInsert')) stored = true;
    if (!refuse && body.has('cmdStorno')) stored = false;
    if (lost && (body.has('cmdInsert') || body.has('cmdStorno'))) throw new TypeError('lost');
    const answer = refuse && (body.has('cmdInsert') || body.has('cmdStorno')) ? REFUSED : stored ? html : EMPTY;
    return new Response(Uint8Array.from(answer, (char) => (char === '•' ? 0x95 : char.charCodeAt(0))));
  });
});
afterEach(() => vi.unstubAllGlobals());

const pressed = () => sent.map((body) => [...body.keys()].find((key) => key.startsWith('cmd')));

test('reads authorizations and their types', () => {
  const { list, types } = readAuthorizations(new DOMParser().parseFromString(html, 'text/html'));
  expect(list).toEqual([VET]);
  expect(types[1]).toEqual({ value: '11', text: 'Vollmacht für Hoftierarzt, insbes. Bestandsanzeige für Untersuchungsanträge' });
  expect(types[3]?.text).toBe('Vollmacht für die Nutzung von FAL-BY (Bayern)');
  expect(readAuthorizations(new DOMParser().parseFromString(EMPTY, 'text/html')).list).toEqual([]);
});

test('grants an authorization and looks whether it is there', async () => {
  stored = false;
  await grantAuthorization({ number: VET.number, type: '11', from: '', until: '' });
  expect(pressed()).toEqual(['cmdAll', 'cmdInsert', 'cmdAll']);
  expect(Object.fromEntries(sent[1]!)).toEqual({ txtBnrNehmerP: '090000000002', codeTypZuo: '11', txtZuoVon: '', txtZuoBis: '', cmdInsert: '2' });
});

test('does not grant the same twice', async () => {
  await expect(grantAuthorization({ number: VET.number, type: '11', from: '', until: '' })).rejects.toMatchObject({ kind: 'rejected' });
  expect(pressed()).toEqual(['cmdAll']);
});

test('shows why HI-Tier refuses', async () => {
  [stored, refuse] = [false, true];
  await expect(grantAuthorization({ number: VET.number, type: '11', from: '', until: '' })).rejects.toMatchObject({
    kind: 'rejected',
    notices: [{ severity: 'error', texts: ['Die Betriebsnummer ist ungültig.'] }],
  });
});

test('revokes exactly the chosen one, also if the answer is lost', async () => {
  lost = true;
  await revokeAuthorization(VET);
  expect(pressed()).toEqual(['cmdSearch', 'cmdStorno', 'cmdAll']);
});

test('revokes nothing if HI-Tier shows another one', async () => {
  await expect(revokeAuthorization({ ...VET, type: '12' })).rejects.toMatchObject({ kind: 'unexpected' });
  expect(pressed()).toEqual(['cmdSearch']);
});
