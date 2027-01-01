import { expect, test } from 'vitest';
import html from '../fixtures/v1/farm-details.html?raw';
import { readFarm } from './farm';

const parse = (text: string) => new DOMParser().parseFromString(text, 'text/html');

test('reads the details of the farm', () => {
  const farm = readFarm(parse(html));
  expect(farm.facts.map(({ label }) => label)).toEqual(['Name', 'Firma', 'Adresse', 'Sonstiges', 'Postanschrift']);
  expect(farm.facts[2]?.lines).toEqual(['Musterdorf', 'Dorfstraße 1', '12345 Musterstadt']);
  expect(farm.types).toContainEqual({ name: 'Landwirtschaftlicher Rinderhalter', status: 'aktiv (und offen)' });
});

test('reads who has access and other connections', () => {
  const farm = readFarm(parse(html));
  expect(farm.authorized).toEqual([{ number: '09 000 000 0104', kind: 'Lese-Vollmacht', name: 'Beispiel Beratung, Beratungsgesellschaft' }]);
  expect(farm.relations).toEqual([
    {
      title: 'Betrieb ist abhängig von',
      entries: [{ number: '09 000 000 0105', kind: 'InVeKoS Unternehmen (P) / VVVO, sonstige Maßnahmen (C)', name: 'Muster, Alex' }],
    },
  ]);
  const hidden = '[Name nicht freigegeben] [Name nicht freigegeben]';
  expect(readFarm(parse(html.replace('Beispiel Beratung<br>Beratungsgesellschaft', hidden))).authorized[0]?.name).toBe('');
});

test('a changed page is an error', () => {
  expect(() => readFarm(parse(html.replace('<strong>Name</strong></td> <td>Muster', '<strong>Titel</strong></td> <td>Muster')))).toThrow('farm details changed');
});
