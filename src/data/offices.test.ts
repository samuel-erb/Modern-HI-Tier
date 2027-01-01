import { expect, test } from 'vitest';
import found from '../fixtures/v1/offices-found.html?raw';
import { readOffices } from './offices';

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

test('reads names, addresses and contacts', () => {
  const offices = readOffices(parse(found));
  expect(offices).toHaveLength(2);
  expect(offices[0]).toEqual({
    number: '09 000 000 0008',
    name: 'Veterinäramt Musterstadt',
    address: ['Dorfstraße 1', '12345 Musterstadt'],
    contact: [{ text: 'Tel: 0000 000000', href: 'tel:0000000000' }, { text: 'Fax: 0000 000001' }, { text: 'amt@example.org', href: 'mailto:amt@example.org' }],
  });
  expect(offices[1]!.contact).toEqual([]);
  expect(() => readOffices(parse('<p>Neu</p>'))).toThrow('offices not found');
});
