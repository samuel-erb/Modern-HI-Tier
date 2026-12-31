import { expect, test, vi } from 'vitest';
import herd from '../src/fixtures/v1/herd.html?raw';
import { endpoints, findSecret, messageCodes, checkRest, checkV1 } from './checks';

const form =
  '<form><input name="txtX" value="1"><input type="submit" name="cmdSubmit" value="Stornieren"><input type="submit" name="cmdSubmit" value="Anzeigen"></form>';

/** Encodes like HI-Tier: one byte per character. */
const asV1 = (html: string) =>
  new Response(Uint8Array.from(html, (z) => (z.charCodeAt(0) < 256 ? z.charCodeAt(0) : 63)));

const json = (value: unknown, status = 200) => new Response(JSON.stringify(value), { status });
const credentials = { farm: '09 000 000 0001', subUser: '', pin: 'test-pin' };

test('V.1: reads the herd and only triggers the display button', async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(asV1(form))
    .mockResolvedValueOnce(asV1(herd));
  expect(await checkV1(request)).toMatchObject({ ok: true });
  expect(String(request.mock.calls[1]?.[1]?.body)).toBe('txtX=1&cmdSubmit=Anzeigen');
});

test('V.1: detects the sign-in page', async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(asV1('<input name="txtLogonPasswort">'));
  expect(await checkV1(request)).toMatchObject({ ok: false });
  expect(request).toHaveBeenCalledTimes(1);
});

test('REST: signs in, uses the secret and signs out', async () => {
  const request = vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(json({ data: [], cache_secret: 'geheim' }))
    .mockResolvedValueOnce(json({ meldungen: [{ schwere: 1, plausi: 121 }] }))
    .mockResolvedValueOnce(json({}));
  const result = await checkRest(request, credentials);
  expect(result.ok).toBe(true);
  expect(result.text).not.toMatch(/geheim|test-pin|0900000/);

  const calls = request.mock.calls;
  expect(calls.map(([, init]) => init?.method ?? 'GET')).toEqual(['GET', 'GET', 'DELETE']);
  expect(calls[2]?.[0]).toBe('/HitCom3/api/hit/session');
  expect(calls.map(([url]) => String(url)).join()).not.toMatch(/geheim|test-pin|0900000/);
  expect(calls[1]?.[1]?.headers).not.toHaveProperty('hit-pin');
});

test('REST: does not retry after an error', async () => {
  const request = vi.fn<typeof fetch>().mockResolvedValue(json([{ schwere: 3, plausi: 9 }], 400));
  expect(await checkRest(request, credentials)).toMatchObject({ ok: false });
  expect(request).toHaveBeenCalledTimes(1);
});

test('reads secret and codes from nested responses', () => {
  expect(findSecret([{ a: { cacheSecret: 'x' } }])).toBe('x');
  expect(messageCodes([{ schwere: 3, plausi: -1, text: 'nicht ausgeben' }])).toEqual(['3/-1']);
});

test('separates test and live system', () => {
  expect(endpoints('/HitTest/menue.asp').rest).toBe('/HitTest3/api/hit');
  expect(endpoints('/HitCom/menue.asp').rest).toBe('/HitCom3/api/hit');
});
