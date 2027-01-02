import { expect, test } from 'vitest';
import { DEFAULTS, exportSettings, importSettings, parseSettings } from './settings';

test('damaged data falls back to the defaults', () => {
  for (const value of [null, 'x', [], {}, { textSize: 'huge', largeTargets: 'yes', breeds: 'FL', appearance: 'blue', herdOrder: 'x', motherAge: 3 }]) expect(parseSettings(value)).toEqual(DEFAULTS);
  expect(parseSettings({ breeds: ['FL', 'FL', 3, '<b>', 'LIM'] }).breeds).toEqual(['FL', 'LIM']);
  expect(parseSettings({ breeds: [] }).breeds).toEqual([]);
});

test('a backup can be restored', () => {
  const settings = { breeds: ['LIM', 'FL'], textSize: 'large', largeTargets: true, appearance: 'dark', herdOrder: 'calvedLast', motherAge: 24 } as const;
  const text = exportSettings({ ...settings, breeds: [...settings.breeds] });
  expect(importSettings(text)).toEqual(settings);
});

test.each(['', 'null', '{}', '{"format":"other","settings":{}}'])('refuses "%s" as a backup', (text) => {
  expect(importSettings(text)).toBeUndefined();
});
