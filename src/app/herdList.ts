import type { Animal } from '../data/herd';
import { earTagKey } from '../design/parseEarTag';

export type Sex = '' | 'W' | 'M';
export type Order = 'earTag' | 'lastDigits' | 'youngest' | 'oldest';

export interface Filter {
  query: string;
  sex: Sex;
  breed: string;
  order: Order;
}

/** "06.10.2024" becomes "20241006", so dates can be compared as text. */
const sortable = (date: string) => date.split('.').reverse().join('');
const digits = (text: string) => text.replace(/\D/g, '');

const compare: Record<Order, (a: Animal, b: Animal) => number> = {
  earTag: (a, b) => a.earTag.localeCompare(b.earTag),
  lastDigits: (a, b) => digits(a.earTag).slice(-5).localeCompare(digits(b.earTag).slice(-5)),
  youngest: (a, b) => sortable(b.born).localeCompare(sortable(a.born)),
  oldest: (a, b) => sortable(a.born).localeCompare(sortable(b.born)),
};

/** Animals on the farm now. The register also lists those that left today, and animals can appear twice. */
export function present(herd: Animal[]): Animal[] {
  const animals = new Map<string, Animal>();
  for (const animal of herd) if (!animal.left) animals.set(animal.earTag, animal);
  return [...animals.values()];
}

/** The number may be typed in any notation, whole or in part. */
export function select(animals: Animal[], { query, sex, breed, order }: Filter): Animal[] {
  // The numeric notation starts with the country code 276 and two filling zeros.
  const wanted = digits(query).replace(/^276(00)?(?=\d{10}$)/, '');
  return animals
    .filter((animal) => digits(animal.earTag).includes(wanted) && (!sex || animal.sex === sex) && (!breed || animal.breed === breed))
    .sort(compare[order]);
}

/** Starts with a BOM so Excel recognizes the umlauts. */
export const toCsv = (animals: Animal[], breedName: (code: string) => string): string =>
  '\uFEFF' +
  [
    ['Ohrmarke', 'Geburtsdatum', 'Geschlecht', 'Rasse', 'Rassename', 'Mutter', 'Zugang'],
    ...animals.map((a) => [a.earTag, a.born, a.sex, a.breed, breedName(a.breed), a.mother, a.arrived]),
  ]
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(';'))
    .join('\r\n');

export const animalHash = (earTag: string) => `#/tiere/${earTagKey(earTag)}`;
