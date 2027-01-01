import { expect, test } from 'vitest';
import farmStatus from '../fixtures/v1/farm-status.html?raw';
import herdHealth from '../fixtures/v1/herd-health.html?raw';
import { readFarmStatus, readHerdHealth } from './health';

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

test('reads the status of the farm', () => {
  expect(readFarmStatus(parse(farmStatus))).toEqual([
    { title: 'BHV1-Betriebsstatus' },
    { title: 'Brucellose / Leukose' },
    { title: 'BVD-Betriebsstatus' },
  ]);
  const page = parse(farmStatus.replace('Kein Berechnungsergebnis <sup>*1) </sup>', 'anerkannt frei'));
  expect(readFarmStatus(page)[0]).toEqual({ title: 'BHV1-Betriebsstatus', result: 'anerkannt frei' });
  expect(() => readFarmStatus(parse('<h2>Anderes</h2>'))).toThrow('no farm status');
});

test('leaves results it does not know to the classic view', () => {
  const page = parse('<h2>BVD-Betriebsstatus</h2><table><tr><td>Status 3</td></tr></table>');
  expect(readFarmStatus(page)).toEqual([{ title: 'BVD-Betriebsstatus', result: 'other' }]);
});

test('reads a calculated status and leaves out what is empty', () => {
  const page = parse(`<h2>BVD-Betriebsstatus, letzte Berechnung: 30.12.2026/17.00</h2><table>
    <tr><td>Ergebnis- Status :</td><td>NU nicht unverdächtig</td></tr><tr><td>HIT- Status :</td><td>V10 geprüft, Phase 1</td></tr>
    <tr><td>Ereignisdatum :</td><td></td></tr><tr><td>Hinweise zur Berechnung :</td><td>Hinweise *1 - Tier mit PI-Status am Betrieb</td></tr><tr><td>Zugänge - Prüfergebnis :</td><td>-1 (KA)</td><td>Zugang nicht geprüft</td><td></td></tr></table><img>`);
  expect(readFarmStatus(page)).toEqual([
    {
      title: 'BVD-Betriebsstatus',
      calculated: '30.12.2026/17.00',
      result: 'nicht unverdächtig',
      facts: [['HIT-Status', 'geprüft, Phase 1'], ['Hinweise zur Berechnung', 'Tier mit PI-Status am Betrieb'], ['Zugänge - Prüfergebnis', 'Zugang nicht geprüft']],
    },
  ]);
});

test('reads the animals with their status', () => {
  const herd = readHerdHealth(parse(herdHealth));
  expect(herd).toMatchObject({ total: 871, codeSet: 'BVD_ERG' });
  expect(herd.animals).toHaveLength(10);
  expect(herd.animals[2]).toEqual({ earTag: 'DE 09 000 00003', code: 'N12', since: '31.01.2024', tested: '17.11.2024', vaccinated: '' });
});

test('an empty result is fine, a changed page is not', () => {
  expect(readHerdHealth(parse(herdHealth.replace('davon 639 Tiere', 'davon 0 Tiere')))).toEqual({ total: 871, animals: [] });
  expect(() => readHerdHealth(parse(herdHealth.replace('Status-Dat', 'Datum')))).toThrow('health register changed');
  expect(() => readHerdHealth(parse(herdHealth.replace('Tiere im Bereich', 'Rinder')))).toThrow('no number of animals');
});

test('an animal that came twice is listed once', () => {
  const page = parse(herdHealth);
  const row = [...page.querySelectorAll('tr')].find(({ cells }) => cells[0]?.textContent?.startsWith('DE 09 000 00003'))!;
  const second = row.cloneNode(true) as HTMLTableRowElement;
  second.querySelector('td[rowspan]')!.remove();
  row.after(second);
  expect(readHerdHealth(page).animals).toHaveLength(10);
});
