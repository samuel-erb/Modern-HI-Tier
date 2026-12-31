import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { deadline, duePeriod, loadZeroReports, readZeroReports, setZeroReport } from './zeroReports';

/** Simulates HI-Tier, which stores the ticks as they arrive. */
let stored: Record<string, boolean> = {};
let refuses = false;
let bodies: URLSearchParams[] = [];
const row = (name: string, index: number) =>
  `<tr><td>${name}</td><td><input type="checkbox" name="chkAuswahlI${index}" value="1" ${stored[`chkAuswahlI${index}`] ? 'checked' : ''}></td><td>Hinweis ${index}</td></tr>`;
/** The list only appears after a button was pressed. */
const page = (listed: boolean) => `<a href="logoff.asp">Abmelden</a><form action="tam_xabawt0m.asp?M=TAM&TAM_GRP=1"><select name="cboTAM_PERIOD"><option value=""></option>
  <option value="252">2025 / II</option><option value="261" ${listed ? 'selected' : ''}>2026 / I</option></select><input type="submit" name="cmdSubmit" value="Anzeigen">
  ${listed ? list() : ''}</form>`;
const list = () => `<table><tr><td>Nutzungsart</td><td>Auswahl</td><td>Hinweis</td></tr>${row('Milchkühe', 1)}${row('Mast', 2)}
  <tr><td>Kälber</td><td>[--]<input type="hidden" name="chkAuswahlI3" value=""></td><td>Erst nach Ende zulässig.</td></tr></table>
  <input type="submit" name="cmdSubmit" value="Speichern / Stornieren">`;

beforeEach(() => {
  stored = { chkAuswahlI2: true };
  refuses = false;
  bodies = [];
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitTest/menue.asp'));
  vi.useFakeTimers({ now: new Date(2026, 11, 31), toFake: ['Date'] });
  vi.stubGlobal('CSS', { escape: (text: string) => text });
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    const body = new URLSearchParams(String(init?.body ?? ''));
    if (body.get('cmdSubmit')?.startsWith('Speichern')) {
      bodies.push(body);
      if (!refuses) stored = Object.fromEntries([1, 2].map((i) => [`chkAuswahlI${i}`, body.has(`chkAuswahlI${i}`)]));
    }
    return new Response(Uint8Array.from(page(body.has('cmdSubmit')), (char) => char.charCodeAt(0)));
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test('reads periods and the state of each type of use', async () => {
  expect(await loadZeroReports()).toEqual({
    periods: [{ value: '252', text: '2025 / II' }, { value: '261', text: '2026 / I' }],
    period: '261',
    reports: [
      { field: 'chkAuswahlI1', usageType: 'Milchkühe', state: 'open', hint: 'Hinweis 1' },
      { field: 'chkAuswahlI2', usageType: 'Mast', state: 'reported', hint: 'Hinweis 2' },
      { field: 'chkAuswahlI3', usageType: 'Kälber', state: 'blocked', hint: 'Erst nach Ende zulässig.' },
    ],
  });
  expect(() => readZeroReports(new DOMParser().parseFromString('', 'text/html'))).toThrow('no periods');
});

test('reporting one type of use leaves the others as they are', async () => {
  await setZeroReport('261', 'Milchkühe', true);
  expect(stored).toEqual({ chkAuswahlI1: true, chkAuswahlI2: true });
  await setZeroReport('261', 'Mast', false);
  expect(stored).toEqual({ chkAuswahlI1: true, chkAuswahlI2: false });
});

test('sends nothing if it is already so or not allowed', async () => {
  await setZeroReport('261', 'Mast', true);
  await expect(setZeroReport('261', 'Kälber', true)).rejects.toMatchObject({ kind: 'rejected' });
  await expect(setZeroReport('252', 'Mast', true)).rejects.toMatchObject({ kind: 'unexpected' });
  expect(bodies).toEqual([]);
});

test('notices if HI-Tier did not store it', async () => {
  refuses = true;
  await expect(setZeroReport('261', 'Milchkühe', true)).rejects.toMatchObject({ kind: 'rejected' });
});

test('chooses the latest half-year that is over', () => {
  const periods = [{ value: '252', text: '2025 / II' }, { value: '261', text: '2026 / I' }, { value: '262', text: '2026 / II' }];
  expect(duePeriod(periods, new Date(2026, 11, 31))).toBe('261');
  expect(duePeriod(periods, new Date(2027, 0, 1))).toBe('262');
  expect(duePeriod(periods, new Date(2026, 5, 30))).toBe('252');
  expect(duePeriod(periods, new Date(2030, 0, 1))).toBeUndefined();
});

test('knows the deadline', () => {
  expect(deadline('2026 / I')).toBe('14.07.2026');
  expect(deadline('2026 / II')).toBe('14.01.2027');
  expect(deadline('2026')).toBeUndefined();
});
