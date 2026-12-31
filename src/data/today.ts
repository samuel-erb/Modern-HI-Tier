import { parseUrl } from '../app/address';
import { daysAgo, germanDate, sortableDate } from './dates';
import { HitError } from './errors';
import { currentFarm } from './session';
import { openFormV1, queryV1 } from './v1';
import { type Cell, clean, readRows } from './v1Page';

export interface Issue {
  id: Cell;
  rule: Cell;
  severity: string;
  report: Cell;
  earTag: string;
  date: string;
}

const ISSUES = ['Vorgang 1)', 'Plausi 2)', 'Schwere', 'Meldung 3)', 'Ohrmarke 4)', 'Datum'] as const;

export const readIssues = (page: Document): Issue[] =>
  readRows(page, ISSUES).map((row) => ({
    id: row['Vorgang 1)'],
    rule: row['Plausi 2)'],
    severity: row.Schwere.text,
    report: row['Meldung 3)'],
    earTag: row['Ohrmarke 4)'].text,
    date: row.Datum.text,
  }));

/** Reports HI-Tier rejects or wants checked. Without an ear tag it lists those of all animals. */
export const loadIssues = async (): Promise<Issue[]> =>
  readIssues(await queryV1('vorglist.asp', 'Anzeigen', { txtAnzeigeLom: '', txtAnzeigeVgNr: '', radAnzeigeUmf: '0' }));

export interface Report {
  kind: string;
  earTag: string;
  date: string;
  reported: string;
  /** Days between event and report, undefined if HI-Tier does not say */
  delay?: number;
}

/** Cattle movements have to be reported within seven days (ViehVerkV). */
export const isLate = ({ delay }: Report) => delay !== undefined && delay > 7;

/** Reads one list per kind of report. The heading names the kind, a missing list needs a notice saying so. */
export function readReports(page: Document): Report[] {
  const reports: Report[] = [];
  const parts = [...page.querySelectorAll<HTMLElement>('h3, table, a[name=FTXZ]')];
  const headings = parts.filter((part) => part.matches('h3') && / am Betrieb/.test(clean(part.textContent)));
  if (headings.length === 0) throw new HitError('unexpected', [], 'no lists of reports');

  for (const heading of headings) {
    const kind = clean(heading.textContent).replace(/ am Betrieb.*/, '');
    const start = parts.indexOf(heading) + 1;
    const end = parts.findIndex((part, i) => i >= start && part.matches('h3'));
    const section = parts.slice(start, end < 0 ? undefined : end);
    const table = section.find((part): part is HTMLTableElement => {
      const cells = part instanceof HTMLTableElement ? [...(part.rows[0]?.cells ?? [])] : [];
      return cells.some((cell) => clean(cell.textContent) === 'Meld.Datum');
    });
    if (!table) {
      if (section.some((part) => /Keine /.test(part.closest('p')?.textContent ?? ''))) continue;
      throw new HitError('unexpected', [], `list missing: ${kind}`);
    }
    const names = [...table.rows[0]!.cells].map((cell) => clean(cell.textContent));
    const [reported, delay] = [names.indexOf('Meld.Datum'), names.indexOf('Frist')];
    if (!names[0]?.startsWith('Ohrmarke') || !names[1]?.toLowerCase().includes('datum')) {
      throw new HitError('unexpected', [], `columns changed: ${kind}`);
    }
    for (const row of [...table.rows].slice(1)) {
      if (row.cells.length !== names.length) continue;
      const text = (index: number) => clean(row.cells[index]?.textContent);
      const days = delay < 0 || text(delay) === '' ? NaN : Number(text(delay));
      reports.push({ kind, earTag: text(0), date: text(1), reported: text(reported), ...(Number.isNaN(days) ? {} : { delay: days }) });
    }
  }
  return reports.sort((a, b) => sortableDate(b.reported).localeCompare(sortableDate(a.reported)));
}

/** Birth, arrival, departure, death, export, EU import, import marking, slaughter */
const KINDS = ['1', '2', '3', '4', '5', '6', '7', '8'];
const OTHER_KINDS = ['9', '10', '11', '12', '13', '14', '16', '17', '18', '19', '20'];

/** Reports sent in the last days, 0 means today. */
export async function loadReports(days: number): Promise<Report[]> {
  const page = await queryV1('meldung.asp', 'Anzeigen', {
    txtAnzeigeBnr12: (await currentFarm()).replace(/^276/, ''),
    txtAnzeigeDat_XIP: `${germanDate(daysAgo(days))} - ${germanDate(new Date())}`,
    radAnzeigeGrenz: '1',
    radAnzeigeSort: '2',
    radAnzeigeUmf: '0',
    ...Object.fromEntries(KINDS.map((kind) => [`chkMeldEnt${kind}`, '1'])),
    ...Object.fromEntries(OTHER_KINDS.map((kind) => [`chkMeldEnt${kind}`, null])),
    // Never store the search at HI-Tier.
    chkSaveSess000: null,
  });
  return readReports(page);
}

export interface NewsItem {
  text: string;
  date: string;
  links: { href: string; text: string }[];
}

/** News are written by others, so only plain text and web links are taken over. */
export function readNews(page: Document): NewsItem[] {
  const table = page.querySelector('table.news');
  if (!table && !/Neuigkeiten/.test(page.body.textContent ?? '')) throw new HitError('unexpected', [], 'no news');
  return [...(table?.querySelectorAll('tr') ?? [])].map((row) => {
    const cell = row.cells[1] ?? row;
    const footer = cell.querySelector('.footer');
    const links = [...cell.querySelectorAll('a[href]')].flatMap((link) => {
      const url = parseUrl(link.getAttribute('href')!, location.origin);
      return url && /^https?:$/.test(url.protocol) ? [{ href: url.href, text: clean(link.textContent) || url.host }] : [];
    });
    const date = /\d\d\.\d\d\.\d{4}/.exec(footer?.textContent ?? '')?.[0] ?? '';
    footer?.remove();
    return { text: clean(cell.textContent), date, links };
  });
}

export const loadNews = async (): Promise<NewsItem[]> => readNews(await openFormV1('neuigkeiten.asp'));
