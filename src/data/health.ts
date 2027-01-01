import { germanDate } from './dates';
import { HitError } from './errors';
import { queryV1 } from './v1';
import { clean, emptied, readNotices } from './v1Page';

/** Health pages have to be told which menu they were opened from. */
const FROM_MENU = '?M=GES';

export interface FarmStatus {
  /** "BHV1-Betriebsstatus" */
  title: string;
  /** Undefined if the veterinary office has not activated the calculation, "other" if it needs the classic view */
  result?: string;
  /** "30.12.2026/17.00", if HI-Tier names it */
  calculated?: string;
  /** Filled rows of the calculation, in the order and words of HI-Tier */
  facts?: [label: string, value: string][];
}

/** "NU nicht unverdächtig" and "-1 (KA) Zugang nicht geprüft" start with codes that only HI-Tier needs. */
const withoutCode = (text: string) => text.replace(/^-?\d+ \(\w+\) /, '').replace(/^[A-Z]{1,3}\d* (?=[a-zäöü])/, '');

const readFacts = (parts: Element[]): [string, string][] =>
  parts
    .flatMap((part) => [...part.querySelectorAll('tr')])
    .filter((row) => row.cells.length > 1 && !row.querySelector('table'))
    .map((row): [string, string] => {
      const [label, ...values] = [...row.cells].map((cell) => clean(cell.textContent));
      return [label!.replace(/\s*:$/, '').replace(/(?<=\w)- /, '-'), withoutCode(values.filter(Boolean).join(' ')).replace(/^Hinweise \*\d+ - /, '')];
    })
    .filter(([label, value]) => label && value);

/** Sections with a heading each. Anything other than plain text or a known table is not interpreted. */
export function readFarmStatus(page: Document): FarmStatus[] {
  const sections = [...page.querySelectorAll('h2')]
    .map((heading) => ({ heading, title: clean(heading.textContent) }))
    .filter(({ title }) => /BHV1|Brucellose|Leukose|BVD/.test(title) && !title.startsWith('Anzeigen'));
  if (sections.length === 0) throw new HitError('unexpected', [], 'no farm status');
  return sections.map(({ heading, title: fullTitle }) => {
    const [title = '', calculated] = fullTitle.split(/, letzte Berechnung: ?/);
    const parts: Element[] = [];
    for (let next = heading.nextElementSibling; next && !/^H[1-6]$/.test(next.tagName); next = next.nextElementSibling) parts.push(next);
    const text = clean(parts.map((part) => part.textContent).join(' '));
    if (/^Kein Berechnungsergebnis\b/.test(text)) return { title };
    const facts = readFacts(parts);
    const result = facts.find(([label]) => label === 'Ergebnis-Status')?.[1];
    if (result) return { title, result, ...(calculated ? { calculated } : {}), facts: facts.filter(([label]) => label !== 'Ergebnis-Status') };
    const plain = text !== '' && parts.every((part) => ['P', 'HR', 'BR'].includes(part.tagName));
    return { title, result: plain ? text : 'other' };
  });
}

export const loadFarmStatus = async (): Promise<FarmStatus[]> => readFarmStatus(await queryV1(`xxxbsta.asp${FROM_MENU}`, 'Anzeigen'));

/** Diseases whose register has one status per animal. For bluetongue there is one per type, which only the classic view shows. */
export const DISEASES = [
  { value: '2', text: 'BVD' },
  { value: '1', text: 'BHV1' },
  { value: '5', text: 'Leukose' },
  { value: '6', text: 'Brucellose' },
  { value: '10', text: 'Paratuberkulose' },
];

/** HI-Tier decides which status is positive or negative, the app never does. */
const RESULTS = {
  conspicuous: ['chkStatus1', 'chkStatus3'],
  none: ['chkStatus4'],
  negative: ['chkStatus2'],
  all: [],
};
export type Result = keyof typeof RESULTS;

export interface AnimalHealth {
  earTag: string;
  code: string;
  since: string;
  tested: string;
  vaccinated: string;
}

export interface HerdHealth {
  total: number;
  /** Official code list that explains the status */
  codeSet?: string;
  animals: AnimalHealth[];
}

export function readHerdHealth(page: Document): HerdHealth {
  const summary = readNotices(page)
    .flatMap(({ texts }) => texts)
    .map((text) => /(\d+) Tiere? im Bereich, davon (\d+) Tiere?/.exec(text))
    .find(Boolean);
  if (!summary) throw new HitError('unexpected', [], 'no number of animals');
  const total = Number(summary[1]);
  if (summary[2] === '0') return { total, animals: [] };

  // The first heading spans two rows, so the second row starts with the date of birth.
  const header = [...page.querySelectorAll('tr')].find(
    (row) => clean(row.cells[0]?.textContent) === 'Geb.datum' && clean(row.previousElementSibling?.querySelector('td')?.textContent) === 'Ohrmarke',
  );
  const headings = [...(header?.cells ?? [])].map((cell) => clean(cell.textContent));
  const position = (heading: string) => headings.indexOf(heading) + 1;
  if (!header || !position('Status') || !position('Status-Dat')) throw new HitError('unexpected', [], 'health register changed');

  const animals = new Map<string, AnimalHealth>();
  for (const row of header.closest('table')!.rows) {
    const text = (index: number) => (index ? clean(row.cells[index]?.textContent) : '');
    const earTag = clean(row.cells[0]?.textContent);
    // Headings are repeated and footnotes follow.
    if (!/^[A-Z]{2} \d/.test(earTag)) continue;
    // An animal that came twice has two rows, and the second one lacks the cells both share.
    if (animals.has(earTag)) continue;
    if (row.cells.length !== headings.length + 2) throw new HitError('unexpected', [], 'health register changed');
    animals.set(earTag, {
      earTag,
      code: text(position('Status')),
      since: text(position('Status-Dat')),
      tested: text(position('letzteUntersuchung')),
      vaccinated: text(position('letzte Impfung')),
    });
  }
  if (animals.size === 0) throw new HitError('unexpected', [], 'no animals');
  const codeSet = /cboAnzeigeCodeset=(\w+)/.exec(header.cells[position('Status') - 1]?.querySelector('a')?.getAttribute('href') ?? '')?.[1];
  return { total, ...(codeSet ? { codeSet } : {}), animals: [...animals.values()] };
}

/** Today's herd with the status for one disease */
export const loadHerdHealth = async (disease: string, result: Result): Promise<HerdHealth> =>
  readHerdHealth(
    await queryV1(`bestreg_ges.asp${FROM_MENU}`, 'Anzeigen', (page) => {
      const tick = (name: string) => {
        const field = page.querySelector<HTMLInputElement>(`input[name=${name}]`);
        if (!field) throw new HitError('unexpected', [], `field not found: ${name}`);
        return [name, field.value];
      };
      return {
        ...emptied(page.querySelector<HTMLInputElement>('input[name=txtBRGSDatVB]')?.form, ['txtAnzeigeBnr12']),
        txtBRGSDatVB: germanDate(new Date()),
        radBRGSForm: '0',
        radBRComp: '0',
        ...Object.fromEntries([`chkTseuche${disease}`, ...RESULTS[result]].map(tick)),
      };
    }),
  );
