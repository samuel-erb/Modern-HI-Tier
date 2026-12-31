import { HitError } from './errors';
import { enqueue, openV1, pressV1, queryV1 } from './v1';
import { clean, readNotices } from './v1Page';

/** What HI-Tier calculates from the reports, next to what is stored for the medicine statistics. Empty if there is none. */
export interface Amount {
  proposed: string;
  stored: string;
}

export interface HerdChange {
  date: string;
  arrived: Amount;
  left: Amount;
}

/** One type of use, for example dairy cows */
export interface MedicineHerd {
  usageType: string;
  start: Amount;
  changes: HerdChange[];
}

export interface HerdProposal {
  /** First day of the half-year */
  date: string;
  herds: MedicineHerd[];
  /** Saving would also change the types of use, which has to be decided in the classic view. */
  changesUsageTypes: boolean;
}

/** Medicine pages have to be told which menu they were opened from. */
const PAGE = 'tam_bestand_rind.asp?M=TAM&TAM_GRP=1';
/** Proposal for all types of use reported at present, animals grouped by HI-Tier */
const REPORTED_TYPES = '75';

const query = (period: string) => ({
  cboTAM_PERIOD: period,
  radHaltArt: REPORTED_TYPES,
  chkWunschNutzArt: '1',
  chkWunschBest: '1',
  chkWunschVeraend: '1',
  chkWunschRegist: null,
});

const changed = (detail: string) => new HitError('unexpected', [], detail);

function readCell(cell: HTMLTableCellElement): string {
  const inputs = [...cell.querySelectorAll<HTMLInputElement>('input')].filter(({ type }) => type !== 'hidden');
  if (inputs.length > 1) throw changed('more than one field in a cell');
  const text = inputs[0] ? inputs[0].value.trim() : clean(cell.textContent);
  return text === '-' ? '' : text;
}

function readAmount(proposed: HTMLTableCellElement, stored: HTMLTableCellElement): Amount {
  const amount = { proposed: readCell(proposed), stored: readCell(stored) };
  if (![amount.proposed, amount.stored].every((text) => /^\d*$/.test(text))) throw changed('not a number');
  return amount;
}

/** V.1 breaks the line after the first word, so there may be no space in the text. */
const USAGE_TYPE = /^Anzahl\s*(.+)$/;

/** Finds the table by its headings and returns the types of use and the rows with data. */
function readTable(page: Document, firstHeading: string, subHeadings: string[]) {
  const table = [...page.querySelectorAll('table')].find(
    ({ rows }) => clean(rows[0]?.cells[0]?.textContent) === firstHeading && USAGE_TYPE.test(clean(rows[0]?.cells[1]?.textContent)),
  );
  if (!table) throw changed(`table not found: ${firstHeading}`);
  const [header, ...rows] = [...table.rows];
  const usageTypes = [...header!.cells].flatMap((cell) => USAGE_TYPE.exec(clean(cell.textContent))?.[1] ?? []);
  const headings = rows.slice(0, subHeadings.length).map((row) => [...row.cells].map((cell) => clean(cell.textContent)).join(' '));
  if (headings.some((text, i) => text !== usageTypes.map(() => subHeadings[i]).join(' '))) throw changed('headings changed');
  const width = 1 + usageTypes.length * (firstHeading === 'Datum' ? 4 : 2);
  const data = rows.slice(subHeadings.length).map((row) => [...row.cells]);
  if (data.some((cells) => cells.length !== width || !/^\d{2}\.\d{2}\.\d{4}$/.test(readCell(cells[0]!)))) throw changed('rows changed');
  return { usageTypes, data };
}

export function readHerdProposal(page: Document): HerdProposal {
  const start = readTable(page, 'Stichtag', ['Soll Ist']);
  const changes = readTable(page, 'Datum', ['Bestandszugang Bestandsabgang', 'Soll Ist Soll Ist']);
  const [first] = start.data;
  if (start.data.length !== 1 || !first || start.usageTypes.join() !== changes.usageTypes.join()) throw changed('herd tables changed');
  const actions = [...page.querySelectorAll<HTMLInputElement>('input[type=radio]')].filter(({ name }) => name !== 'radHaltArt');
  const chosen = actions.filter(({ checked }) => checked);
  return {
    date: readCell(first[0]!),
    herds: start.usageTypes.map((usageType, i) => ({
      usageType,
      start: readAmount(first[1 + i * 2]!, first[2 + i * 2]!),
      changes: changes.data
        .map((cells) => ({
          date: readCell(cells[0]!),
          arrived: readAmount(cells[1 + i * 4]!, cells[2 + i * 4]!),
          left: readAmount(cells[3 + i * 4]!, cells[4 + i * 4]!),
        }))
        .filter(({ arrived, left }) => [arrived, left].some(({ proposed, stored }) => proposed || stored)),
    })),
    changesUsageTypes:
      new Set(actions.map(({ name }) => name)).size !== chosen.length ||
      chosen.some((input) => !clean(input.closest('tr')?.textContent).startsWith('bleibt unverändert')),
  };
}

/** For a change, zero and nothing stored mean the same. At the start of the half-year a zero has to be stored, too. */
export const isStored = ({ herds }: HerdProposal): boolean =>
  herds.every(
    ({ start, changes }) =>
      start.stored !== '' &&
      Number(start.proposed) === Number(start.stored) &&
      changes.every(({ arrived, left }) => [arrived, left].every(({ proposed, stored }) => Number(proposed) === Number(stored))),
  );

export const loadHerdProposal = async (period: string): Promise<HerdProposal> =>
  readHerdProposal(await queryV1(PAGE, 'Anzeigen', query(period)));

async function open(period: string) {
  await openV1('menue.asp');
  const page = await pressV1(await openV1(PAGE), PAGE, 'Anzeigen', query(period));
  return { page, proposal: readHerdProposal(page) };
}

/**
 * Stores what HI-Tier proposes, but only if it still proposes what the user has seen.
 * What counts is what HI-Tier shows afterwards.
 */
export const acceptHerdProposal = (period: string, seen: HerdProposal): Promise<void> =>
  enqueue(async () => {
    const { page, proposal } = await open(period);
    if (JSON.stringify(proposal) !== JSON.stringify(seen)) {
      throw new HitError('rejected', [{ severity: 'error', texts: ['Der Vorschlag hat sich inzwischen geändert. Prüfe ihn noch einmal.'] }]);
    }
    if (proposal.changesUsageTypes) throw new HitError('unexpected', [], 'would change types of use');
    if (isStored(proposal)) return;

    let notices: ReturnType<typeof readNotices> = [];
    try {
      notices = readNotices(await pressV1(page, PAGE, 'Ändern / Speichern'));
    } catch (error) {
      if (!(error instanceof HitError) || (error.kind !== 'uncertain' && error.kind !== 'unexpected')) throw error;
    }
    const after = await open(period).catch(() => {
      throw new HitError('uncertain');
    });
    if (!isStored(after.proposal)) throw new HitError('rejected', notices.filter(({ severity }) => severity !== 'success'));
  });
