import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cancelReplacement, orderReplacement, readReplacementForm } from './replacements';

const KIND = '<select name="cboLomArtKe"><option value="">&lt;Wähle&gt;</option><option value="0">konventionell</option></select>';
const page = (kind = KIND, key = '', text = '') => `<a href="logoff.asp">Abmelden</a>
  ${text && `<p><strong><a name="FTXZ">Es gibt <font>1 Erfolgsmeldung</font>:</a></strong><br><font>${text}</font></p>`}
  <form action="l_nachb.asp"><input name="txtNachbLom"><input type="hidden" name="txtKeyL" value="${key}">
  <input type="radio" name="radBestzahl" value="1"><input type="radio" name="radBestzahl" value="2">
  <select name="cboBestgrnd"><option value="0">&lt;Wählen Sie den Grund&gt;</option><option value="1">Verlust</option></select>${kind}
  ${['Einfügen', 'Stornieren', 'Suchen'].map((value) => `<input type="submit" name="cmdSubmit" value="${value}">`).join('')}</form>`;

let bodies: string[] = [];
function hitier(form: string, answers: Record<string, string>) {
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    const button = /cmdSubmit=(\w+)/.exec(String(init?.body ?? ''))?.[1];
    if (button) bodies.push(String(init!.body));
    return new Response(Uint8Array.from(button ? answers[button]! : form, (char) => char.charCodeAt(0)));
  });
}
const sent = (index: number) => Object.fromEntries(new URLSearchParams(bodies[index]!.replace('%FC', 'ue')));
const ORDER = { earTag: 'DE 09 000 00001', both: true, reason: '1', kind: '0' };

beforeEach(() => {
  bodies = [];
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitTest/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
});
afterEach(() => vi.unstubAllGlobals());

test('reads the choices without placeholders', () => {
  const read = (html: string) => readReplacementForm(new DOMParser().parseFromString(html, 'text/html'));
  expect(read(page())).toEqual({ reasons: [{ value: '1', text: 'Verlust' }], kinds: [{ value: '0', text: 'konventionell' }] });
  expect(read(page('')).kinds).toEqual([]);
  expect(() => read('<form></form>')).toThrow('reasons not found');
});

test('orders with and without a kind of tag', async () => {
  const done = page(KIND, '', 'Nachbestellung erfolgreich in der Zentrale gespeichert!');
  hitier(page(), { Einf: done });
  expect(await orderReplacement(ORDER)).toEqual({ state: 'done' });
  expect(sent(0)).toMatchObject({ txtNachbLom: 'DE 09 000 00001', radBestzahl: '2', cboBestgrnd: '1', cboLomArtKe: '0' });
  hitier(page(''), { Einf: done });
  await orderReplacement({ ...ORDER, both: false, kind: '' });
  expect(sent(1)).toMatchObject({ radBestzahl: '1', cboBestgrnd: '1' });
  expect(sent(1)).not.toHaveProperty('cboLomArtKe');
});

test('cancels only the order of this animal', async () => {
  const cancelled = page(KIND, '', 'Erfolgreich in der Zentrale storniert, erfolgreich storniert!');
  hitier(page(), { Suchen: page(KIND, '276000900000001'), Stornieren: cancelled });
  expect(await cancelReplacement(ORDER.earTag)).toEqual({ state: 'done' });
  hitier(page(), { Suchen: page(KIND, '276000900000002'), Stornieren: cancelled });
  await expect(cancelReplacement(ORDER.earTag)).rejects.toMatchObject({ kind: 'unexpected' });
});
