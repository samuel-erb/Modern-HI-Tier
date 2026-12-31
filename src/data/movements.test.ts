import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cancelMovement, type Movement, sendMovement } from './movements';

const MOVEMENT: Movement = { direction: 'departure', earTag: 'DE 09 000 00001', date: '31.12.2026', partner: '' };

const notice = (heading: string, text: string) => `<p><strong><a name="FTXZ">Es gibt <font>1 ${heading}</font>:</a></strong><br><font>${text}</font></p>`;
/** The form as HI-Tier returns it, with keys if a report was found or stored */
const form = (keys = false, extra = '', button = '') => `<a href="logoff.asp">Abmelden</a>${extra}<form action="l_beweg.asp">
  <input type="radio" name="radBewegungsart" value="1"><input type="radio" name="radBewegungsart" value="2" ${keys ? 'checked' : ''}>
  <input name="txtBewLom" value=""><input type="hidden" name="txtKeyL" value="${keys ? '276000900000001' : ''}">
  <input name="txtBewdat" value=""><input type="hidden" name="txtKeyD" value="${keys ? '31.12.2026' : ''}"><input name="txtAndererBnr12" value="">
  ${['Einfügen', 'Ändern', 'Stornieren', 'Suchen', button].map((value) => `<input type="submit" name="cmdSubmit" value="${value}">`).join('')}</form>`;
const STORED = form(true, notice('Erfolgsmeldung', 'Abgangsmeldung für das Tier DE 09 000 00001 zum 31.12.2026 erfolgreich in der Zentrale eingefügt!'));
const CANCELLED = form(false, notice('Erfolgsmeldung', 'Abgangsmeldung für das Tier DE 09 000 00001 zum 31.12.2026 erfolgreich in der Zentrale storniert!'));

const pressed: string[] = [];
/** Answers per button. Pages opened without a button are the empty form. */
function hitier(answers: Record<string, string | Error>) {
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    let answer: string | Error | undefined = form();
    if (init?.body) {
      const button = /cmdSubmit=([^&]*)/.exec(String(init.body))![1]!.replace('%FC', 'ü').replace('%E4', 'ä');
      pressed.push(button);
      answer = answers[button];
    }
    if (typeof answer !== 'string') throw answer ?? new Error('unexpected button');
    return new Response(Uint8Array.from(answer, (char) => char.charCodeAt(0)));
  });
}

beforeEach(() => {
  pressed.length = 0;
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitTest/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
});
afterEach(() => vi.unstubAllGlobals());

test('an explicit confirmation counts as sent', async () => {
  hitier({ Einfügen: STORED });
  expect(await sendMovement(MOVEMENT)).toEqual({ state: 'done' });
  expect(pressed).toEqual(['Einfügen']);
});

test('a mere hint does not count as sent', async () => {
  hitier({ Einfügen: form(false, notice('Hinweis', 'Die Funktion steht nur Verwaltungsstellen zur Verfügung.')), Suchen: form() });
  await expect(sendMovement(MOVEMENT)).rejects.toMatchObject({ kind: 'rejected', notices: [{ severity: 'hint' }] });
});

test('a question is only confirmed on request', async () => {
  hitier({ Einfügen: form(false, notice('Nachfrage', 'Die Ohrmarke ist ungültig.'), 'Bestätigen'), Bestätigen: STORED });
  const outcome = await sendMovement(MOVEMENT);
  expect(outcome).toMatchObject({ state: 'question', texts: ['Die Ohrmarke ist ungültig.'] });
  expect(pressed).toEqual(['Einfügen']);
  expect(outcome.state === 'question' && (await outcome.confirm())).toEqual({ state: 'done' });
});

test('after a lost answer it looks for the report instead of sending twice', async () => {
  hitier({ Einfügen: new TypeError('offline'), Suchen: form(true) });
  expect(await sendMovement(MOVEMENT)).toEqual({ state: 'done' });
  hitier({ Einfügen: new TypeError('offline'), Suchen: form() });
  await expect(sendMovement(MOVEMENT)).rejects.toMatchObject({ kind: 'network' });
  hitier({ Einfügen: new TypeError('offline'), Suchen: new TypeError('offline') });
  await expect(sendMovement(MOVEMENT)).rejects.toMatchObject({ kind: 'uncertain' });
  expect(pressed.filter((button) => button === 'Einfügen')).toHaveLength(3);
});

test('an unknown wording is settled by looking for the report', async () => {
  const odd = form(false, notice('Erfolgsmeldung', 'Alles in Ordnung.'));
  hitier({ Einfügen: odd, Suchen: form(true) });
  expect(await sendMovement(MOVEMENT)).toEqual({ state: 'done' });
  hitier({ Suchen: form(true), Stornieren: odd });
  await expect(cancelMovement(MOVEMENT)).rejects.toMatchObject({ kind: 'rejected' });
});

test('cancels only the report that was found', async () => {
  hitier({ Suchen: form(true), Stornieren: CANCELLED });
  expect(await cancelMovement(MOVEMENT)).toEqual({ state: 'done' });
  hitier({ Suchen: form(), Stornieren: CANCELLED });
  await expect(cancelMovement(MOVEMENT)).rejects.toMatchObject({ kind: 'rejected' });
  await expect(cancelMovement({ ...MOVEMENT, date: '30.12.2026' })).rejects.toMatchObject({ kind: 'rejected' });
  hitier({ Suchen: form(true), Stornieren: CANCELLED });
  await expect(cancelMovement({ ...MOVEMENT, date: '30.12.2026' })).rejects.toMatchObject({ kind: 'unexpected' });
  expect(pressed.filter((button) => button === 'Stornieren')).toHaveLength(1);
});
