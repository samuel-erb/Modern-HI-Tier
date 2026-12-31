import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cancelExit, type Exit, readExitChoices, sendExit } from './exits';

const BUTTONS = ['Einfügen', 'Stornieren', 'Suchen'].map((value) => `<input type="submit" name="cmdSubmit" value="${value}">`).join('');
const notice = (text: string) => `<p><strong><a name="FTXZ">Es gibt <font>1 Erfolgsmeldung</font>:</a></strong><br><font>${text}</font></p>`;
const death = (key = '', date = '', text = '') => `<a href="logoff.asp">Abmelden</a>${text && notice(text)}
  <form action="l_tod.asp"><input name="txtTodLom"><input type="hidden" name="txtKeyL" value="${key}"><input name="txtTodDat" value="${date}">
  <table><tr><td><input type="radio" name="radTodesart" value="1"></td><td>Verendung</td><td><input type="radio" name="radTodesart" value="10"> Diebstahl</td></tr></table>${BUTTONS}</form>`;
const EXPORT = `<form action="l_export.asp"><input name="txtExpLom"><input name="txtExpdat"><select name="cboExpLand">
  <option value="000">&lt;Bitte wählen Sie das Zielland&gt;</option><option value="756">756 Schweiz(CH)</option><option value="178">178 Kongo (Brazzaville)(CG)</option><option value="040">040 Österreich(AT)</option></select>${BUTTONS}</form>`;

const EXIT: Exit = { kind: 'death', earTag: 'DE 09 000 00001', date: '30.12.2026', choice: '1' };
let bodies: string[] = [];
function hitier(answers: Record<string, string>) {
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    const button = /cmdSubmit=(\w+)/.exec(String(init?.body ?? ''))?.[1];
    if (button) bodies.push(String(init!.body));
    return new Response(Uint8Array.from(button ? answers[button]! : death(), (char) => char.charCodeAt(0)));
  });
}

beforeEach(() => {
  bodies = [];
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitTest/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
});
afterEach(() => vi.unstubAllGlobals());

test('reads causes and countries from the form', () => {
  const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');
  expect(readExitChoices(parse(death()), 'death')).toEqual([{ value: '1', text: 'Verendung' }, { value: '10', text: 'Diebstahl' }]);
  expect(readExitChoices(parse(EXPORT), 'export')).toEqual([{ value: '178', text: 'Kongo (Brazzaville) (CG)' }, { value: '040', text: 'Österreich (AT)' }, { value: '756', text: 'Schweiz (CH)' }]);
  expect(() => readExitChoices(parse('<form></form>'), 'export')).toThrow('choices of export');
});

test('sends a death', async () => {
  hitier({ Einf: death('', '', 'Todesmeldung erfolgreich in der Zentrale gespeichert!') });
  expect(await sendExit(EXIT)).toEqual({ state: 'done' });
  expect(Object.fromEntries(new URLSearchParams(bodies[0]!.replace('%FC', 'ue')))).toMatchObject({
    txtTodLom: 'DE 09 000 00001', txtTodDat: '30.12.2026', radTodesart: '1',
  });
});

test('cancels only the report of this animal and day', async () => {
  const cancelled = death('', '', 'Todesmeldung erfolgreich in der Zentrale storniert!');
  hitier({ Suchen: death('276000900000001', '30.12.2026'), Stornieren: cancelled });
  expect(await cancelExit(EXIT)).toEqual({ state: 'done' });
  hitier({ Suchen: death('276000900000001', '29.12.2026'), Stornieren: cancelled });
  await expect(cancelExit(EXIT)).rejects.toMatchObject({ kind: 'unexpected' });
  expect(bodies.filter((body) => body.includes('Stornieren'))).toHaveLength(1);
});
