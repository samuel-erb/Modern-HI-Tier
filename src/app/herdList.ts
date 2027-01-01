import { sortableDate } from '../data/dates';
import type { Animal } from '../data/herd';
import type { HerdOrder } from '../settings/settings';
import { earTagKey } from '../design/parseEarTag';

export type Sex = '' | 'W' | 'M';

export interface Filter {
  query: string;
  sex: Sex;
  breed: string;
  order: HerdOrder;
}

const digits = (text: string) => text.replace(/\D/g, '');

/** Animals without a known calving come last in both directions. */
const byCalving = (direction: 1 | -1) => (a: Animal, b: Animal) =>
  a.lastCalving && b.lastCalving
    ? direction * sortableDate(a.lastCalving).localeCompare(sortableDate(b.lastCalving))
    : Number(!a.lastCalving) - Number(!b.lastCalving);

const compare: Record<HerdOrder, (a: Animal, b: Animal) => number> = {
  earTag: (a, b) => a.earTag.localeCompare(b.earTag),
  lastDigits: (a, b) => digits(a.earTag).slice(-5).localeCompare(digits(b.earTag).slice(-5)),
  youngest: (a, b) => sortableDate(b.born).localeCompare(sortableDate(a.born)),
  oldest: (a, b) => sortableDate(a.born).localeCompare(sortableDate(b.born)),
  calvedLast: byCalving(-1),
  calvedFirst: byCalving(1),
};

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
    ['Ohrmarke', 'Geburtsdatum', 'Geschlecht', 'Rasse', 'Rassename', 'Mutter', 'Zugang', 'Kalbungen', 'Letzte Kalbung'],
    ...animals.map((a) => [a.earTag, a.born, a.sex, a.breed, breedName(a.breed), a.mother, a.arrived, String(a.calvings ?? ''), a.lastCalving ?? '']),
  ]
    .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(';'))
    .join('\r\n');

export const animalHash = (earTag: string) => `#/tiere/${earTagKey(earTag)}`;
