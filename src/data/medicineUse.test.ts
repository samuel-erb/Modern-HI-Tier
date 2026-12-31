import { afterEach, expect, test, vi } from 'vitest';
import html from '../fixtures/v1/tam-usage.html?raw';
import { loadMedicineUse, readMedicineUse } from './medicineUse';

afterEach(() => vi.unstubAllGlobals());

test('reads what the vet reported', () => {
  const uses = readMedicineUse(new DOMParser().parseFromString(html, 'text/html'));
  expect(uses).toHaveLength(7);
  expect(uses[0]).toEqual({ date: '15.02.2025', medicine: 'Musterpräparat A', usageType: 'RN6', animals: '4', amount: '47,63 ml', days: '7' });
  expect(uses[3]?.amount).toBe('5,16 g');
});

test('forgets earlier searches but keeps the farm', async () => {
  const bodies: URLSearchParams[] = [];
  const page = `<a href="logoff.asp">Abmelden</a><form action="tam_meldungxabaw.asp?M=TAM&TAM_GRP=1"><input type="hidden" name="M" value="TAM">
    <input type="text" name="txtAnzeigeBnrHA_XIP" value="09 000 000 0001"><input type="text" name="txtTAMA_NAME" value="alt">
    <select name="cboTAM_PERIODvon"><option value=""></option><option value="252" selected></option><option value="262"></option></select>
    <select name="cboTAM_PERIODbis"><option value=""></option><option value="262"></option></select><input type="checkbox" name="chkTAMB_FORM1" value="1" checked>
    <input type="radio" name="radAnzeigeSort" value="0" checked><input type="radio" name="radAnzeigeUmf" value="1" checked>
    <input type="submit" name="cmdSubmit" value="Anzeigen"></form><p><strong><a name="FTXZ">Es gibt <font>1 Hinweis</font>:</a></strong><br><font>Keine Daten gefunden</font></p>`;
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitTest/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    if (init?.body) bodies.push(new URLSearchParams(String(init.body)));
    return new Response(Uint8Array.from(page, (char) => char.charCodeAt(0)));
  });
  expect(await loadMedicineUse('262')).toEqual([]);
  expect(Object.fromEntries(bodies[0]!)).toEqual({
    M: 'TAM', txtAnzeigeBnrHA_XIP: '09 000 000 0001', txtTAMA_NAME: '', cboTAM_PERIODvon: '262', cboTAM_PERIODbis: '262',
    radAnzeigeSort: '2', radAnzeigeUmf: '0', cmdSubmit: 'Anzeigen',
  });
});
