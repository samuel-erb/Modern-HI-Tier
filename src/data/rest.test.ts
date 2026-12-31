import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { queryRest, readMessages, signInRest, signOutRest } from './rest';

const fetchMock = vi.fn<typeof fetch>();
beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal('fetch', fetchMock);
  vi.stubGlobal('location', new URL('https://www2.hi-tier.de/HitTest/menue.asp'));
});
afterEach(() => vi.unstubAllGlobals());

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const session = { farm: '276090000000001', subUser: '', secret: 'top-secret' };

/** Real reply of the public test system without credentials. */
const SIGNED_OUT = [{ text: 'Anmeldung erforderlich, Secret oder Credentials fehlen', schwere: 3, plausi: -1, spalten: null }];

test('sends the PIN once, in a header only', async () => {
  fetchMock.mockResolvedValueOnce(json({ cache_secret: 'top-secret' })).mockResolvedValueOnce(json({})).mockResolvedValueOnce(json({}));
  expect(await signInRest(session.farm, '', 'test-pin', 300)).toEqual(session);
  await queryRest(session, { entity: 'GEBURT', columns: ['LOM', 'GEB_DATR'], condition: 'BNR15;=;1' });
  await signOutRest(session);

  const calls = fetchMock.mock.calls;
  expect(calls[1]?.[0]).toBe('/HitTest3/api/hit/GEBURT?columns=LOM%3BGEB_DATR&condition=BNR15%3B%3D%3B1');
  expect(calls[2]).toMatchObject(['/HitTest3/api/hit/session', { method: 'DELETE' }]);
  expect(calls.map(([url]) => String(url)).join()).not.toMatch(/test-pin|top-secret/);
  expect(calls.map(([, init]) => 'hit-pin' in (init?.headers as object))).toEqual([true, false, false]);
});

test('does not retry a rejected sign-in', async () => {
  fetchMock.mockResolvedValue(json([{ text: 'PIN falsch', schwere: 3, plausi: 1 }], 400));
  await expect(signInRest(session.farm, '', 'test-pin', 300)).rejects.toMatchObject({
    kind: 'rejected',
    notices: [{ severity: 'error', texts: ['PIN falsch'] }],
  });
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test('detects an expired session', async () => {
  fetchMock.mockResolvedValue(json(SIGNED_OUT, 400));
  await expect(queryRest(session, { entity: 'GEBURT', columns: ['LOM'] })).rejects.toMatchObject({ kind: 'session-expired' });
});

test('treats unknown severities and replies as problems', async () => {
  expect(readMessages([{ schwere: 1, text: 'a' }, { x: { schwere: -99, text: 'b' } }])).toEqual([
    { severity: 'hint', texts: ['a'] },
    { severity: 'error', texts: ['b'] },
  ]);
  fetchMock.mockResolvedValueOnce(new Response('<html>'));
  await expect(queryRest(session, { entity: 'GEBURT', columns: ['LOM'] })).rejects.toMatchObject({ kind: 'unexpected' });
});
