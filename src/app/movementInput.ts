import { sortableDate } from '../data/dates';
import type { Animal } from '../data/herd';
import type { Direction } from '../data/movements';
import { parseFarm } from '../data/session';
import { earTagKey, parseEarTag } from '../design/parseEarTag';

const digits = (text: string) => text.replace(/\D/g, '');

/** Written like in the reports of HI-Tier, for example "DE 09 000 00417" */
export function displayTag(text: string): string {
  const tag = parseEarTag(text)!;
  return `${tag.prefix} ${tag.number.replace(' ', '')}`;
}

const NOUNS = {
  animals: { none: 'Kein Tier in deinem Bestand endet so.', several: 'Tiere enden so.' },
  openTags: { none: 'Keine deiner offenen Ohrmarken endet so.', several: 'offene Ohrmarken enden so.' },
};

/** Finds the ear tag meant by the full number or, within the given ones, by its last digits. */
export function resolveTag(input: string, among: Pick<Animal, 'earTag'>[], kind: keyof typeof NOUNS = 'animals'): { tag: string } | { error: string } {
  if (parseEarTag(input)) return { tag: displayTag(input) };
  const [, country = '', rest = ''] = /^\s*([A-Z]{2})?([^A-Z]*)$/i.exec(input) ?? [];
  const wanted = digits(rest);
  if (wanted.length < 2) return { error: 'Gib die ganze Ohrmarke ein, zum Beispiel DE 09 000 00417.' };
  const matches = among.filter(({ earTag }) => digits(earTag).endsWith(wanted) && earTag.startsWith(country.toUpperCase()));
  if (matches.length === 1) return { tag: matches[0]!.earTag };
  return matches.length === 0
    ? { error: `${NOUNS[kind].none} Gib die ganze Ohrmarke ein.` }
    : { error: `${matches.length} ${NOUNS[kind].several} Gib mehr Ziffern ein.` };
}

export interface Draft {
  direction: Direction;
  tags: string[];
  date: string;
  partner: string;
}

/** Problems that would make HI-Tier refuse the report */
export function findErrors({ tags, date, partner }: Draft, today: string): { tags?: string; date?: string; partner?: string } {
  return {
    ...(tags.length === 0 ? { tags: 'Füge mindestens ein Tier hinzu.' } : {}),
    ...(!/^\d\d\.\d\d\.\d{4}$/.test(date)
      ? { date: 'Wähle ein Datum.' }
      : sortableDate(date) > sortableDate(today)
        ? { date: 'Das Datum darf nicht in der Zukunft liegen.' }
        : {}),
    ...(partner.trim() && !parseFarm(partner) ? { partner: 'Eine Betriebsnummer hat 12 Ziffern.' } : {}),
  };
}

/** Things HI-Tier accepts without a word although they are usually mistakes */
export function findWarning(tag: string, { direction, date }: Draft, herd: Animal[] | undefined): string | undefined {
  if (!herd) return undefined;
  const animal = herd.find(({ earTag }) => earTagKey(earTag) === earTagKey(tag));
  if (direction === 'arrival') return animal && 'Steht schon in deinem Bestand.';
  if (!animal) return 'Steht nicht in deinem Bestand. Vielleicht ist der Abgang schon gemeldet.';
  if (animal.arrived && sortableDate(date) < sortableDate(animal.arrived)) return `Kam erst am ${animal.arrived} in deinen Bestand.`;
  return undefined;
}

export const movementHash = (direction: Direction, tags: string[] = []) =>
  `#/melden/${direction === 'arrival' ? 'zugang' : 'abgang'}${tags.length > 0 ? `/${tags.map(earTagKey).join('+')}` : ''}`;

export function readMovementHash(hash: string): { direction: Direction; tags: string[] } | undefined {
  const match = /^#\/melden\/(zugang|abgang)(?:\/([A-Z0-9+]+))?$/i.exec(hash);
  if (!match) return undefined;
  const tags = (match[2] ?? '').split('+').filter((tag) => parseEarTag(tag)).map(displayTag);
  return { direction: match[1]!.toLowerCase() === 'zugang' ? 'arrival' : 'departure', tags: [...new Set(tags)] };
}
