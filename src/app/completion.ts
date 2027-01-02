import type { Animal } from '../data/herd';
import { earTagKey, parseEarTag } from '../design/parseEarTag';

export interface Suggestion {
  tag: string;
  /** Helps to recognize the animal */
  detail?: string;
}

export const sexName = (sex: string) => ({ W: 'weiblich', M: 'männlich' })[sex] ?? sex;

export const suggestAnimals = (herd: Animal[]): Suggestion[] =>
  herd.map(({ earTag, sex, born }) => ({ tag: earTag, detail: [sexName(sex), born && `geboren ${born}`].filter(Boolean).join(', ') }));

/** Ear tags containing what was typed. Those ending with it come first, because people know the last digits. */
export function complete(typed: string, among: Suggestion[]): Suggestion[] {
  const wanted = typed.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!wanted || parseEarTag(typed)) return [];
  const found = among.filter(({ tag }) => earTagKey(tag).includes(wanted));
  const ends = ({ tag }: Suggestion) => earTagKey(tag).endsWith(wanted);
  return found.sort((a, b) => Number(ends(b)) - Number(ends(a)) || a.tag.localeCompare(b.tag));
}
