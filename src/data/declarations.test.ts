import { afterEach, expect, test, vi } from 'vitest';
import consent from '../fixtures/v1/consent-found.html?raw';
import production from '../fixtures/v1/production-found.html?raw';
import sharing from '../fixtures/v1/sharing-found.html?raw';
import { germanDate } from './dates';
import { readConsent, readProduction, readSharing, saveConsent, saveProduction, saveSharing } from './declarations';

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');
const TODAY = germanDate(new Date());

afterEach(() => vi.unstubAllGlobals());

/** Answers with the first page until something is stored, then with the second one. */
function simulate(before: string, after: string) {
  const sent: Record<string, string>[] = [];
  let html = before;
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitTest/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    const body = init?.body ? String(init.body) : '';
    if (/Speichern/.test(body)) {
      sent.push(Object.fromEntries(new URLSearchParams(body)));
      html = after;
    }
    return new Response(Uint8Array.from(html, (char) => char.charCodeAt(0)));
  });
  return sent;
}

test('reads the production that applies now', () => {
  expect(readProduction(parse(production))).toEqual({ since: '01.03.2020', kinds: ['chkPROD_S_MUK'], organic: false });
  // After cancelling, the form still shows the old values.
  const none = `${production.slice(0, production.indexOf('<table>'))}<p><strong><a name="FTXZ">Es gibt 1 Hinweis:</a></strong><font>Es liegen noch keine Daten vor.</font></p>`;
  expect(readProduction(parse(none))).toBeUndefined();
  expect(() => readProduction(parse(production.replace('Mastrinder', 'Anderes')))).toThrow('list not found');
});

test('stores a production from today on', async () => {
  const sent = simulate(production, production.replace('<td>Nein</td><td>Ja</td>', '<td>Ja</td><td>Nein</td>'));
  await saveProduction({ kinds: ['chkPROD_S_MIK'], organic: false });
  expect(sent).toEqual([{ txtPROD_VON: TODAY, txtPROD_BIS: '', radPROD_V_OEK: '0', chkPROD_S_MIK: '1', cmdSubmit: '\ufffdndern / Speichern' }]);
});

test('reports a change that HI-Tier did not store', async () => {
  simulate(production, production);
  await expect(saveProduction({ kinds: ['chkPROD_S_MIK'], organic: false })).rejects.toMatchObject({ kind: 'rejected' });
});

test('reads and stores the consent', async () => {
  expect(readConsent(parse(consent))).toEqual({
    answer: 'yes', since: '17.11.2008', statement: 'Ich mache von der Möglichkeit Gebrauch und bin damit einverstanden (Beispieltext).',
  });
  const sent = simulate(consent, consent.replace('<td>Ja</td>', '<td>Nein</td>'));
  await saveConsent('no');
  expect(sent[0]).toMatchObject({ txtERK_RG_VON: TODAY, radERK_RG: '2' });
});

test('reads and stores who may see data', async () => {
  const stored = readSharing(parse(sharing));
  expect(Object.values(stored)).toEqual(['0', '0', '0', '0', '0', '0', '0']);
  const never = readSharing(parse(sharing.replace(/Angaben zur[^<]*/, 'Keine Daten für die angegebenen Suchwerte gefunden')));
  expect(never.radDF_VOLLM).toBe('');
  const after = sharing.replace('name="radDF_VOLLM" value="0" checked', 'name="radDF_VOLLM" value="0"').replace('name="radDF_VOLLM" value="1"', 'name="radDF_VOLLM" value="1" checked');
  const sent = simulate(sharing, after);
  await saveSharing({ ...stored, radDF_VOLLM: '1' });
  expect(sent[0]).toMatchObject({ radDF_VOLLM: '1', radDF_MORT: '0' });
});
