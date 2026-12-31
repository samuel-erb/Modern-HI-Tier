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
