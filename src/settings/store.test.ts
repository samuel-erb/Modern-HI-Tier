import { beforeEach, expect, test, vi } from 'vitest';

const FARM = '276090000000001';
const saved = new Map<string, string>();

/** Loads a fresh copy of the store, like a new page does. */
async function openPage(path: string) {
  history.replaceState(null, '', path);
  vi.resetModules();
  localStorage.setItem(path.startsWith('/HitTest/') ? 'hi-tier-neu.test.farm' : 'hi-tier-neu.farm', FARM);
  return import('./store');
}

beforeEach(() => {
  saved.clear();
  localStorage.clear();
  vi.stubGlobal('GM', {
    getValue: async (key: string) => saved.get(key),
    setValue: async (key: string, value: string) => void saved.set(key, value),
  });
});

test('keeps settings in the script storage and merges changes of other tabs', async () => {
  const first = await openPage('/HitCom/menue.asp');
  const second = await openPage('/HitCom/menue.asp');
  await first.updateSettings((settings) => ({ ...settings, breeds: ['FL'] }));
  await second.updateSettings((settings) => ({ ...settings, largeTargets: true }));
  expect([...saved.values()].map((text) => JSON.parse(text))).toMatchObject([{ breeds: ['FL'], textSize: 'normal', largeTargets: true }]);
  expect(Object.keys(localStorage)).toEqual(['hi-tier-neu.farm']);
});

test('live and test system do not share settings or the farm', async () => {
  await (await openPage('/HitCom/menue.asp')).updateSettings((settings) => ({ ...settings, breeds: ['FL'] }));
  await (await openPage('/HitTest/menue.asp')).updateSettings((settings) => {
    expect(settings.breeds).toBeUndefined();
    return settings;
  });
  expect(saved.size).toBe(2);
});
