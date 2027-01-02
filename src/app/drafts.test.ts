import { beforeEach, expect, test, vi } from 'vitest';

const FARMS = ['276090000000001', '276090000000002'] as const;
const KEY = '#/melden/abgang';

/** Loads the page again, like after signing in. */
async function load(farm?: string) {
  vi.resetModules();
  if (farm) localStorage.setItem('hi-tier-neu.farm', farm);
  else localStorage.removeItem('hi-tier-neu.farm');
  return import('./drafts');
}

beforeEach(() => {
  history.replaceState(null, '', '/HitCom/menue.asp');
  localStorage.clear();
  sessionStorage.clear();
});

test('a draft survives signing in again, but only for the same farm', async () => {
  (await load(FARMS[0])).writeDraft(KEY, { tags: ['DE 09 000 00001'] });
  expect((await load()).readDrafts()).toEqual({});
  expect((await load(FARMS[1])).readDrafts()).toEqual({});
  const { readDrafts, writeDraft } = await load(FARMS[0]);
  expect(readDrafts()).toEqual({ [KEY]: { tags: ['DE 09 000 00001'] } });
  writeDraft(KEY);
  expect((await load(FARMS[0])).readDrafts()).toEqual({});
});

test('damaged data is ignored', async () => {
  sessionStorage.setItem('hi-tier-neu.drafts', '{');
  expect((await load(FARMS[0])).readDrafts()).toEqual({});
});

test('describes drafts', async () => {
  const { draftTitle } = await load();
  expect(draftTitle(KEY, { tags: ['DE 09 000 00001', 'DE 09 000 00002'] })).toBe('Abgang: DE 09 000 00001 und 1 weitere');
  expect(draftTitle('#/melden/geburt/DE0900000001', { calf: '', mother: 'DE 09 000 00001' })).toBe('Geburt: DE 09 000 00001');
  expect(draftTitle('#/melden/tod', { earTag: '' })).toBe('Tod oder Verlust');
  expect(draftTitle('#/betrieb/vollmachten', {})).toBeUndefined();
});
