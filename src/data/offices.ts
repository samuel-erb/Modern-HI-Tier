import { HitError } from './errors';
import { openFormV1, queryV1 } from './v1';
import { clean, readNotices } from './v1Page';

/** Offices a farm may have to contact, with the code of V.1 */
export const OFFICE_TYPES = [
  { value: '8', text: 'Veterinäramt' },
  { value: '14', text: 'Regionalstelle (Ohrmarken, HI-Tier)' },
  { value: '12', text: 'Adressdatenstelle' },
  { value: '6', text: 'Landwirtschaftsamt' },
  { value: '82', text: 'Untersuchungsamt' },
  { value: '86', text: 'Tierseuchenkasse' },
  { value: '5400', text: 'Kontrollstelle für Cross Compliance' },
] as const;

export const STATES = [
  'Schleswig-Holstein', 'Hamburg', 'Niedersachsen', 'Bremen', 'Nordrhein-Westfalen', 'Hessen', 'Rheinland-Pfalz', 'Baden-Württemberg',
  'Bayern', 'Saarland', 'Berlin', 'Brandenburg', 'Mecklenburg-Vorpommern', 'Sachsen', 'Sachsen-Anhalt', 'Thüringen',
];

export interface Office {
  number: string;
  name: string;
  address: string[];
  /** With a link if it can be called or written to */
  contact: { text: string; href?: string }[];
}

function lines(cell: Element | undefined): string[] {
  const copy = cell?.cloneNode(true) as Element | undefined;
  for (const br of copy?.querySelectorAll('br') ?? []) br.replaceWith('\n');
  return (copy?.textContent ?? '').split('\n').map(clean).filter(Boolean);
}

function readContact(text: string): Office['contact'][number] {
  const email = /[^\s@:]+@[^\s@]+/.exec(text)?.[0];
  if (email) return { text, href: `mailto:${email}` };
  const phone = /fax/i.test(text) ? undefined : /\+?\d[\d /()-]{5,}$/.exec(text)?.[0];
  return phone ? { text, href: `tel:${phone.replace(/[^+\d]/g, '')}` } : { text };
}

export function readOffices(page: Document): Office[] {
  const header = [...page.querySelectorAll('tr')].find(
    ({ cells }) => cells.length === 4 && clean(cells[0]?.textContent) === 'Amts-Nr.' && clean(cells[3]?.textContent) === 'Kontakt',
  );
  if (!header) {
    if (readNotices(page).some(({ texts }) => texts.some((text) => /^(Keine |0 Datensätze)/.test(text)))) return [];
    throw new HitError('unexpected', [], 'offices not found');
  }
  return [...header.closest('table')!.rows]
    .slice(header.rowIndex + 1)
    .filter(({ cells }) => cells.length === 4 && /^[\d ]+$/.test(clean(cells[0]?.textContent)))
    .map(({ cells }) => ({
      number: clean(cells[0]?.textContent),
      name: lines(cells[1]).join(', '),
      address: lines(cells[2]),
      contact: lines(cells[3]).map(readContact),
    }));
}

export const loadOffices = async (type: string, state: string): Promise<Office[]> =>
  readOffices(await queryV1('betrl_tx.asp', 'Anzeigen', { cboBetrTyp: type, cboLand: state }));

/** State of the signed-in farm, which is the start of its number. Empty if unknown. */
export async function loadOwnState(): Promise<string> {
  const number = (await openFormV1('l_betr.asp')).querySelector<HTMLInputElement>('[name=txtAnzeigeBnr12]')?.value ?? '';
  const state = Number(number.trim().slice(0, 2));
  return STATES[state - 1] ? String(state) : '';
}
