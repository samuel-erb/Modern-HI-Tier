import { sortableDate } from '../data/dates';
import type { Animal } from '../data/herd';
import { earTagKey, parseEarTag } from '../design/parseEarTag';
import { displayTag } from './movementInput';

export interface BirthDraft {
  calf: string;
  mother: string;
  date: string;
  sex: '' | 'W' | 'M';
  breed: string;
  /** Text of the choice, which depends on the farm */
  litter: string;
  downer: boolean;
  umbilicalHernia: boolean;
  retainedPlacenta: boolean;
  course: string;
  whereabouts: string;
  embryoTransfer: boolean;
}

/** Problems that would make HI-Tier refuse the report. Both ear tags are already resolved. */
export const findBirthErrors = (draft: BirthDraft, today: string): Partial<Record<keyof BirthDraft, string>> => ({
  ...(!/^\d\d\.\d\d\.\d{4}$/.test(draft.date)
    ? { date: 'Wähle ein Datum.' }
    : sortableDate(draft.date) > sortableDate(today)
      ? { date: 'Das Datum darf nicht in der Zukunft liegen.' }
      : {}),
  ...(draft.sex ? {} : { sex: 'Wähle das Geschlecht.' }),
  ...(draft.litter ? {} : { litter: 'Wähle, ob es ein Mehrling ist.' }),
  ...(draft.breed ? {} : { breed: 'Wähle eine Rasse.' }),
  ...(earTagKey(draft.calf) === earTagKey(draft.mother) ? { calf: 'Kalb und Mutter haben dieselbe Ohrmarke.' } : {}),
});

export function findBirthWarnings({ calf, mother }: BirthDraft, herd: Animal[] | undefined): string[] {
  if (!herd) return ['Der Bestand ist nicht geladen, deshalb wurden die Tiere nicht damit verglichen.'];
  const find = (tag: string) => herd.find(({ earTag }) => earTagKey(earTag) === earTagKey(tag));
  const cow = find(mother);
  return [
    ...(find(calf) ? ['Die Ohrmarke des Kalbs steht schon in deinem Bestand.'] : []),
    ...(!cow ? ['Die Mutter steht nicht in deinem Bestand.'] : cow.sex === 'M' ? ['Die Mutter ist als männlich gemeldet.'] : []),
  ];
}

export const birthHash = (mother?: string) => `#/melden/geburt${mother ? `/${earTagKey(mother)}` : ''}`;

export function readBirthHash(hash: string): { mother: string } | undefined {
  const match = /^#\/melden\/geburt(?:\/([A-Z0-9]+))?$/i.exec(hash);
  if (!match) return undefined;
  return { mother: match[1] && parseEarTag(match[1]) ? displayTag(match[1]) : '' };
}
