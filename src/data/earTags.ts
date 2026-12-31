import { sortableDate } from './dates';
import { queryV1 } from './v1';
import { clean } from './v1Page';

export interface EarTagStock {
  /** Tags without a birth. By default HI-Tier lists only a part of the last four series. */
  open: string[];
  /** The one to use next, undefined if none is left */
  next?: string;
}

/**
 * Tags are used in order, but lost ones leave gaps. So the next one is the first open tag
 * after the one of the latest birth, not the first open tag at all.
 */
export function readEarTagStock(page: Document): EarTagStock {
  const tags = [...page.querySelectorAll('td')].flatMap((cell) => {
    const match = cell.querySelector('td') ? null : /^(DE \d\d \d{3} \d{5}) ?(.*)$/.exec(clean(cell.textContent));
    return match ? [{ tag: match[1]!, open: match[2] === 'neue Geburtsmeldung', born: /^Geburt (\S+)$/.exec(match[2]!)?.[1] ?? '' }] : [];
  });
  let latest = -1;
  tags.forEach(({ born }, index) => {
    if (born && (latest < 0 || sortableDate(born) >= sortableDate(tags[latest]!.born))) latest = index;
  });
  const next = tags.slice(latest + 1).find(({ open }) => open) ?? tags.find(({ open }) => open);
  return { open: tags.filter(({ open }) => open).map(({ tag }) => tag), ...(next ? { next: next.tag } : {}) };
}

export const loadEarTagStock = async () => readEarTagStock(await queryV1('lomseriev.asp', 'Daten anzeigen'));
