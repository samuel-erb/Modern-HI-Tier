import type { Animal } from '../data/herd';
import { earTagKey, parseEarTag } from '../design/parseEarTag';
import { displayTag } from './movementInput';

export interface Suggestion {
  tag: string;
  /** Helps to recognize the animal */
  detail?: string;
}

export const sexName = (sex: string) => ({ W: 'weiblich', M: 'männlich' })[sex] ?? sex;

export const suggestAnimals = (herd: Animal[]): Suggestion[] =>
  herd.map(({ earTag, sex, born }) => ({ tag: earTag, detail: [sexName(sex), born && `geboren ${born}`].filter(Boolean).join(', ') }));

/** An ear tag as typed consists of the country and the digits. Without a country it is a German one. */
export function splitTag(value: string): { country: string; digits: string } {
  const match = /^\s*([A-Z]{2})\s*(.*)$/i.exec(value);
  return match ? { country: match[1]!.toUpperCase(), digits: match[2]! } : { country: 'DE', digits: value };
}

/** The opposite of splitTag. A pasted ear tag may bring its own country, as letters or in the numeric notation. */
export function joinTag(country: string, digits: string): string {
  const withCountry = /^\s*(?:[A-Z]{2}|(?:\d\s*){15}$)/i.test(digits);
  if (withCountry) return parseEarTag(digits) ? displayTag(digits) : digits;
  return country === 'DE' ? digits : `${country} ${digits}`;
}

/** True if there are no digits yet, even if a country is chosen */
export const isEmptyTag = (value: string) => splitTag(value).digits.trim() === '';

/** Ear tags containing what was typed. Those ending with it come first, because people know the last digits. */
export function complete(typed: string, among: Suggestion[]): Suggestion[] {
  if (isEmptyTag(typed)) return [];
  const key = earTagKey(typed);
  const [, country = '', wanted = ''] = /^([A-Z]{2})?(.*)$/.exec(key)!;
  const found = among.filter(({ tag }) => earTagKey(tag).startsWith(country) && earTagKey(tag).includes(wanted));
  if (found.some(({ tag }) => earTagKey(tag) === key)) return [];
  const ends = ({ tag }: Suggestion) => earTagKey(tag).endsWith(wanted);
  return found.sort((a, b) => Number(ends(b)) - Number(ends(a)) || a.tag.localeCompare(b.tag));
}
