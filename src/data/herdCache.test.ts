import { beforeEach, expect, test, vi } from 'vitest';
import { forgetHerd, keepHerd } from './herdCache';

beforeEach(() => {
  forgetHerd();
  vi.useRealTimers();
});

test('loads once until it is forgotten or too old', async () => {
  vi.useFakeTimers();
  const load = vi.fn(async () => load.mock.calls.length);
  expect([await keepHerd(load), await keepHerd(load)]).toEqual([1, 1]);
  forgetHerd();
  expect(await keepHerd(load)).toBe(2);
  vi.advanceTimersByTime(6 * 60_000);
  expect(await keepHerd(load)).toBe(3);
});

test('does not keep a failure', async () => {
  await expect(keepHerd(() => Promise.reject(new Error('offline')))).rejects.toThrow('offline');
  expect(await keepHerd(async () => 'herd')).toBe('herd');
});
