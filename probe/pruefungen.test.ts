import { expect, test, vi } from 'vitest';
import bestand from '../src/testdaten/v1/bestand.html?raw';
import { adressen, findeSchluessel, meldungscodes, pruefeRest, pruefeV1 } from './pruefungen';

const maske =
  '<form><input name="txtX" value="1"><input type="submit" name="cmdSubmit" value="Stornieren"><input type="submit" name="cmdSubmit" value="Anzeigen"></form>';

/** Kodiert wie HI-Tier: ein Byte je Zeichen. */
const alsV1 = (html: string) =>
  new Response(Uint8Array.from(html, (z) => (z.charCodeAt(0) < 256 ? z.charCodeAt(0) : 63)));

const json = (wert: unknown, status = 200) => new Response(JSON.stringify(wert), { status });
const zugang = { betrieb: '09 000 000 0001', mitbenutzer: '', pin: 'test-pin' };

test('V.1: liest den Bestand und löst nur „Anzeigen“ aus', async () => {
  const holen = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(alsV1(maske))
    .mockResolvedValueOnce(alsV1(bestand));
  expect(await pruefeV1(holen)).toMatchObject({ ok: true });
  expect(String(holen.mock.calls[1]?.[1]?.body)).toBe('txtX=1&cmdSubmit=Anzeigen');
});

test('V.1: erkennt die Anmeldeseite', async () => {
  const holen = vi.fn<typeof fetch>().mockResolvedValue(alsV1('<input name="txtLogonPasswort">'));
  expect(await pruefeV1(holen)).toMatchObject({ ok: false });
  expect(holen).toHaveBeenCalledTimes(1);
});

test('REST: meldet an, nutzt den Schlüssel und meldet ab', async () => {
  const holen = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(json({ daten: [], cache_secret: 'geheim' }))
    .mockResolvedValueOnce(json({ meldungen: [{ schwere: 1, plausi: 121 }] }))
    .mockResolvedValueOnce(json({}));
  const ergebnis = await pruefeRest(holen, zugang);
  expect(ergebnis.ok).toBe(true);
  expect(ergebnis.text).not.toMatch(/geheim|test-pin|0900000/);

  const aufrufe = holen.mock.calls;
  expect(aufrufe.map(([, init]) => init?.method ?? 'GET')).toEqual(['GET', 'GET', 'DELETE']);
  expect(aufrufe[2]?.[0]).toBe('/HitCom3/api/hit/session');
  expect(aufrufe.map(([url]) => String(url)).join()).not.toMatch(/geheim|test-pin|0900000/);
  expect(aufrufe[1]?.[1]?.headers).not.toHaveProperty('hit-pin');
});

test('REST: versucht es nach einem Fehler nicht erneut', async () => {
  const holen = vi.fn<typeof fetch>().mockResolvedValue(json([{ schwere: 3, plausi: 9 }], 400));
  expect(await pruefeRest(holen, zugang)).toMatchObject({ ok: false });
  expect(holen).toHaveBeenCalledTimes(1);
});

test('liest Schlüssel und Codes aus verschachtelten Antworten', () => {
  expect(findeSchluessel([{ a: { cacheSecret: 'x' } }])).toBe('x');
  expect(meldungscodes([{ schwere: 3, plausi: -1, text: 'nicht ausgeben' }])).toEqual(['3/-1']);
});

test('trennt Testdatenbank und Echtbetrieb', () => {
  expect(adressen('/HitTest/menue.asp').rest).toBe('/HitTest3/api/hit');
  expect(adressen('/HitCom/menue.asp').rest).toBe('/HitCom3/api/hit');
});
