import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { type Birth, cancelBirth, readBirthForm, sendBirth } from './births';

const BIRTH: Birth = {
  calf: 'DE 09 000 00021',
  mother: 'DE 09 000 00001',
  date: '30.12.2026',
  sex: 'W',
  breedName: 'Fleckvieh',
  litter: 'Ja',
  downer: false,
  umbilicalHernia: false,
  retainedPlacenta: false,
  course: '',
  whereabouts: '',
  embryoTransfer: false,
};

const radio = (name: string, no: string) => `<input type="radio" name="${name}" value="${no}" checked><input type="radio" name="${name}" value="1">`;
const page = (key = '', text = '') => `<a href="logoff.asp">Abmelden</a>
  ${text && `<p><strong><a name="FTXZ">Es gibt <font>1 Erfolgsmeldung</font>:</a></strong><br><font>${text}</font></p>`}
  <form action="l_gebu.asp"><input name="txtGebLom"><input type="hidden" name="txtKeyL" value="${key}"><input name="txtGebdat"><input name="txtMutterLom">
  <select name="cboRasse"><option value="">Rasse</option><option value="11">11 Fleckvieh</option><option value="66">66 Fleckvieh-Simmental</option></select>
  <input type="radio" name="radGeschlecht" value="2"><input type="radio" name="radGeschlecht" value="1">
  <input type="radio" name="radMehrling" value="0"><input type="radio" name="radMehrling" value="1">
  ${radio('radGebFest', '4')}${radio('radGebNabbr', '0')}${radio('radGebNagebv', '0')}
  ${['Einfügen', 'Stornieren', 'Suchen'].map((value) => `<input type="submit" name="cmdSubmit" value="${value}">`).join('')}</form>`;

let bodies: string[] = [];
function hitier(answers: Record<string, string>) {
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    const button = /cmdSubmit=(\w+)/.exec(String(init?.body ?? ''))?.[1];
    if (button) bodies.push(String(init!.body));
    const answer = button ? answers[button]! : page();
    return new Response(Uint8Array.from(answer, (char) => char.charCodeAt(0)));
  });
}

beforeEach(() => {
  bodies = [];
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitTest/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
});
afterEach(() => vi.unstubAllGlobals());

test('fills in the birth form and leaves what was not stated', async () => {
  hitier({ Einf: page('276000900000021', 'Geburtsmeldung für das Tier DE 09 000 00021 erfolgreich in der Zentrale eingefügt!') });
  expect(await sendBirth(BIRTH)).toEqual({ state: 'done' });
  expect(Object.fromEntries(new URLSearchParams(bodies[0]!.replace('%FC', 'ue')))).toMatchObject({
    txtGebLom: 'DE 09 000 00021',
    txtMutterLom: 'DE 09 000 00001',
    txtGebdat: '30.12.2026',
    cboRasse: '11',
    radGeschlecht: '2',
    radMehrling: '1',
  });
});

test('states a single calf explicitly, because HI-Tier demands it', async () => {
  hitier({ Einf: page('', 'Geburtsmeldung erfolgreich in der Zentrale eingefügt!') });
  await sendBirth({ ...BIRTH, litter: 'Nein' });
  expect(bodies[0]).toContain('radMehrling=0');
});

// Layout as seen at a farm of a milk recording association: texts are in cells of their own.
const EXTENDED = page().replace(/<input type="radio" name="radMehrling".*\n/, `<table><tr><td><input type="radio" name="radMehrladr" value="1"></td><td>Einling</td>
  <td><input type="radio" name="radMehrladr" value="2"></td><td>Zwilling</td></tr></table>
  <select name="cboVerlauf"><option value=" ">&lt;keine Angaben&gt;</option><option value="1">1 leicht</option></select>
  <select name="cboVerbleib"><option value=" ">&lt;keine Angaben&gt;</option><option value="2">2 z.Mast</option></select>
  <input type="radio" name="radEmbryo" value="0"><input type="radio" name="radEmbryo" value="1">`);

test('reads both kinds of birth forms', () => {
  const read = (html: string) => readBirthForm(new DOMParser().parseFromString(html, 'text/html'));
  expect(read(page())).toEqual({ litters: ['Nein', 'Ja'] });
  expect(read(EXTENDED)).toEqual({
    litters: ['Einling', 'Zwilling', 'Drilling', 'Vierling'],
    extended: { courses: [{ value: '1', text: 'leicht' }], whereabouts: [{ value: '2', text: 'z.Mast' }] },
  });
  expect(() => read('<form></form>')).toThrow('litter choices not found');
});

test('fills in the extended form', async () => {
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    if (init?.body) bodies.push(String(init.body));
    const answer = init?.body ? page('', 'Geburtsmeldung erfolgreich in der Zentrale eingefügt!') : EXTENDED;
    return new Response(Uint8Array.from(answer, (char) => char.charCodeAt(0)));
  });
  await sendBirth({ ...BIRTH, litter: 'Einling', course: '1', embryoTransfer: true });
  const sent = Object.fromEntries(new URLSearchParams(bodies[0]!.replace('%FC', 'ue')));
  expect(sent).toMatchObject({ radMehrladr: '1', cboVerlauf: '1', cboVerbleib: ' ', radEmbryo: '1' });
});

test('does not send what HI-Tier filled in from the previous attempt', async () => {
  const done = page('', 'Geburtsmeldung erfolgreich in der Zentrale eingefügt!');
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    if (init?.body) bodies.push(String(init.body));
    const stale = page().replace('name="radGebNabbr" value="1"', 'name="radGebNabbr" value="1" checked').replace('</form>', '<input type="text" name="txtOther" value="alt"></form>');
    return new Response(Uint8Array.from(init?.body ? done : stale, (char) => char.charCodeAt(0)));
  });
  await sendBirth(BIRTH);
  expect(bodies[0]).not.toContain('radGebNabbr');
  expect(new URLSearchParams(bodies[0]!.replace('%FC', 'ue')).get('txtOther')).toBe('');
});

test('looks for the birth if the answer cannot be read', async () => {
  const odd = page().replace('</a>', '</a><p><a name="FTXZ">Es gibt 1 Sonstiges:</a></p>');
  hitier({ Einf: odd, Suchen: page('276000900000021') });
  expect(await sendBirth(BIRTH)).toEqual({ state: 'done' });
  expect(bodies).toHaveLength(2);
});

test('sends nothing if the breed is not offered', async () => {
  hitier({});
  await expect(sendBirth({ ...BIRTH, breedName: 'Einhorn' })).rejects.toMatchObject({ kind: 'unexpected' });
  expect(bodies).toEqual([]);
});

test('cancels only the birth of this calf', async () => {
  const cancelled = page('', 'Geburtsmeldung erfolgreich in der Zentrale storniert!');
  hitier({ Suchen: page('276000900000021'), Stornieren: cancelled });
  expect(await cancelBirth(BIRTH.calf)).toEqual({ state: 'done' });
  hitier({ Suchen: page('276000900000022'), Stornieren: cancelled });
  await expect(cancelBirth(BIRTH.calf)).rejects.toMatchObject({ kind: 'unexpected' });
  expect(bodies.filter((body) => body.includes('Stornieren'))).toHaveLength(1);
});
