import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { errorText, HitError } from './errors';
import { queryV1 } from './v1';
import { readNotices, readRows } from './v1Page';
import { encodeForm } from './windows1252';

const files = import.meta.glob<string>('../fixtures/v1/*.html', { query: '?raw', import: 'default', eager: true });
const html = (name: string) => files[`../fixtures/v1/${name}.html`]!;
const page = (name: string) => new DOMParser().parseFromString(html(name), 'text/html');

/** Encodes like HI-Tier: one byte per character. */
const asV1 = (text: string) => new Response(Uint8Array.from(text, (char) => (char.charCodeAt(0) < 256 ? char.charCodeAt(0) : 63)));

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitCom/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
});
afterEach(() => vi.unstubAllGlobals());

const MENU = '<a href="logoff.asp">Abmelden</a>';
const FORM =
  '<form action="bestreg.asp"><input name="txtX" value="für"><input type="checkbox" name="chkY" value="1" checked>' +
  '<input type="submit" name="cmdSubmit" value="Stornieren"><input type="submit" name="cmdSubmit" value="Anzeigen"></form>';

test('every fixture has readable notices', () => {
  for (const name of Object.keys(files)) {
    const doc = new DOMParser().parseFromString(files[name]!, 'text/html');
    for (const notice of readNotices(doc)) expect(notice.texts.length, name).toBeGreaterThan(0);
  }
});

test.each([
  ['herd', 'hint', 'Bestandsregister Umfang'],
  ['reports-today', 'hint', 'Keine Meldungen von heute gefunden!'],
  ['animal-error', 'question', 'Die angegebene Ohrmarkennummer ist ungültig.'],
  ['authorizations', 'error', 'Bitte geben Sie Suchkriterien'],
  ['herd-date-error', 'error', 'Bitte geben Sie das Von-Datum'],
  ['deadlines', 'success', '5 Betriebe im Bereich'],
  ['ear-tag-series', 'success', '3 zugeteilte Ohrmarkenserien'],
])('reads the notice of %s as %s', (name, severity, text) => {
  const [notice] = readNotices(page(name));
  expect(notice?.severity).toBe(severity);
  expect(notice?.texts[0]).toContain(text);
});

test('refuses to guess unknown kinds of notices', () => {
  const doc = new DOMParser().parseFromString('<p><a name="FTXZ">Es gibt 1 Neues</a></p>', 'text/html');
  expect(() => readNotices(doc)).toThrow(HitError);
});

test('reads the herd by column name', () => {
  const rows = readRows(page('herd'), ['Ohrmarke', 'Rasse', 'Mutter', 'Zugang', 'Abgang']);
  expect(rows.length).toBeGreaterThan(3);
  expect(rows[0]).toMatchObject({
    Ohrmarke: { text: 'DE 09 000 00001', href: expect.stringContaining('einztier.asp') },
    Rasse: { text: 'XFF' },
    Mutter: { text: 'DE 09 000 00002' },
    Zugang: { text: '21.07.2025' },
    Abgang: { text: '' },
  });
  expect(rows.every((row) => /^DE 09 000 \d{5}$/.test(row.Ohrmarke.text))).toBe(true);
});

test('reads movements', () => {
  const rows = readRows(page('reports'), ['Ohrmarke', 'Abgangsdatum', 'Frist']);
  expect(rows[0]).toMatchObject({ Ohrmarke: { text: 'DE 09 000 00001' }, Abgangsdatum: { text: '14.01.2026' }, Frist: { text: '1' } });
});

test('separates empty lists from changed pages', () => {
  expect(readRows(page('vaccinations'), ['Not a column'])).toEqual([]);
  expect(() => readRows(page('herd'), ['Ohrmarke', 'Not a column'])).toThrow('list not found');
});

test('encodes forms in windows-1252', () => {
  expect(encodeForm([['txtName', 'Müller & Söhne €'], ['x', 'ł']])).toBe('txtName=M%FCller+%26+S%F6hne+%80&x=%26%23322%3B');
});

test('submits only the display button and keeps the values of the page', async () => {
  fetchMock.mockResolvedValueOnce(asV1(MENU)).mockResolvedValueOnce(asV1(FORM)).mockResolvedValueOnce(asV1(html('herd')));
  const doc = await queryV1('bestreg.asp', 'Anzeigen', { chkY: null });
  expect(readRows(doc, ['Ohrmarke']).length).toBeGreaterThan(3);
  expect(fetchMock.mock.calls[0]?.[0]).toBe('/HitCom/menue.asp');
  const [url, init] = fetchMock.mock.calls[2]!;
  expect(url).toBe('/HitCom/bestreg.asp');
  expect(init?.body).toBe('txtX=f%FCr&cmdSubmit=Anzeigen');
});

test('runs queries one after the other, also after a failure', async () => {
  const urls: string[] = [];
  let running = 0;
  fetchMock.mockImplementation(async (url, init) => {
    expect(++running).toBe(1);
    await Promise.resolve();
    running--;
    urls.push(`${init?.method ?? 'GET'} ${String(url)}`);
    return String(url).includes('menue') ? asV1(MENU) : asV1(init?.method ? html('herd') : FORM);
  });
  const failing = queryV1('bestreg.asp', 'Suchen');
  const working = queryV1('bestreg.asp', 'Anzeigen');
  await expect(failing).rejects.toThrow('button not found');
  await working;
  const open = ['GET /HitCom/menue.asp', 'GET /HitCom/bestreg.asp'];
  expect(urls).toEqual([...open, ...open, 'POST /HitCom/bestreg.asp']);
});

test('refuses buttons that change data', async () => {
  await expect(queryV1('bestreg.asp', 'Stornieren' as never)).rejects.toThrow('button not allowed');
  expect(fetchMock).not.toHaveBeenCalled();
});

test('submits nothing if the page has changed', async () => {
  fetchMock.mockImplementation(async () => asV1(FORM));
  await expect(queryV1('bestreg.asp', 'Suchen')).rejects.toThrow('button not found');
  await expect(queryV1('bestreg.asp', 'Anzeigen', { txtNew: '1' })).rejects.toThrow('field not found');
  fetchMock.mockImplementation(async () => asV1(FORM.replace('bestreg.asp', 'https://example.org/')));
  await expect(queryV1('bestreg.asp', 'Anzeigen')).rejects.toThrow('form leaves');
  expect(fetchMock.mock.calls.every(([, init]) => init?.method === undefined)).toBe(true);
});

test('translates errors for the user', async () => {
  const fail = () => queryV1('einztier.asp', 'Anzeigen').catch((error: unknown) => errorText(error));
  fetchMock.mockResolvedValueOnce(asV1('<input name="txtLogonPasswort">'));
  expect(await fail()).toContain('Sitzung ist abgelaufen');
  fetchMock.mockResolvedValueOnce(asV1(MENU)).mockResolvedValueOnce(asV1(FORM)).mockResolvedValueOnce(asV1(html('animal-error')));
  expect(await fail()).toBe('Die angegebene Ohrmarkennummer ist ungültig.');
  fetchMock.mockRejectedValueOnce(new TypeError('offline'));
  expect(await fail()).toContain('nicht erreichbar');
  fetchMock.mockResolvedValueOnce(new Response('', { status: 500 }));
  expect(await fail()).toContain('klassische Ansicht');
});
