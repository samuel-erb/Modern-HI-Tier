import { HitError } from './errors';
import { enqueue, openFormV1, openV1, pressV1, queryV1 } from './v1';
import { clean, readNotices } from './v1Page';

export interface Period {
  /** "261" */
  value: string;
  /** "2026 / I" */
  text: string;
}

/** One type of use, for example dairy cows */
export interface ZeroReport {
  field: string;
  usageType: string;
  /** blocked: HI-Tier does not accept a zero report, the hint says why */
  state: 'reported' | 'open' | 'blocked';
  hint: string;
}

export interface ZeroReports {
  periods: Period[];
  period: string;
  reports: ZeroReport[];
}

/** Medicine pages have to be told which menu they were opened from. */
const PAGE = 'tam_xabawt0m.asp?M=TAM&TAM_GRP=1';

export function readZeroReports(page: Document): ZeroReports {
  const select = page.querySelector<HTMLSelectElement>('select[name=cboTAM_PERIOD]');
  if (!select) throw new HitError('unexpected', [], 'no periods');
  return {
    periods: [...select.options].map(({ value, text }) => ({ value, text: clean(text) })).filter(({ value }) => value !== ''),
    period: select.value,
    reports: [...page.querySelectorAll<HTMLInputElement>('input[name^=chkAuswahlI]')].map((input) => {
      const cells = [...(input.closest('tr')?.cells ?? [])].map((cell) => clean(cell.textContent));
      if (cells.length !== 3) throw new HitError('unexpected', [], 'zero reports changed');
      const state = input.type !== 'checkbox' ? 'blocked' : input.checked ? 'reported' : 'open';
      return { field: input.name, usageType: cells[0]!, state, hint: cells[2]! };
    }),
  };
}

/** Without a period HI-Tier chooses the one that is due. */
export const loadZeroReports = async (period?: string): Promise<ZeroReports> =>
  readZeroReports(await (period ? queryV1(PAGE, 'Anzeigen', { cboTAM_PERIOD: period }) : openFormV1(PAGE)));

async function open(period: string) {
  await openV1('menue.asp');
  const page = await pressV1(await openV1(PAGE), PAGE, 'Anzeigen', { cboTAM_PERIOD: period });
  const reports = readZeroReports(page);
  if (reports.period !== period) throw new HitError('unexpected', [], 'wrong period');
  return { page, reports: reports.reports };
}

/**
 * Stores or cancels a zero report. HI-Tier has one button for both and goes by the ticks of all
 * types of use, so the others are sent as they are. What counts is what HI-Tier shows afterwards.
 */
export const setZeroReport = (period: string, usageType: string, reported: boolean): Promise<void> =>
  enqueue(async () => {
    const wanted = reported ? 'reported' : 'open';
    const find = (reports: ZeroReport[]) => reports.find((report) => report.usageType === usageType);
    const { page, reports } = await open(period);
    const before = find(reports);
    if (!before) throw new HitError('unexpected', [], 'type of use not found');
    if (before.state === wanted) return;
    if (before.state === 'blocked') throw new HitError('rejected', [{ severity: 'error', texts: [before.hint] }]);

    let notices: ReturnType<typeof readNotices> = [];
    try {
      notices = readNotices(await pressV1(page, PAGE, 'Speichern / Stornieren', { [before.field]: reported ? '1' : null }));
    } catch (error) {
      if (!(error instanceof HitError) || (error.kind !== 'uncertain' && error.kind !== 'unexpected')) throw error;
    }
    const after = await open(period).catch(() => {
      throw new HitError('uncertain');
    });
    if (find(after.reports)?.state !== wanted) throw new HitError('rejected', notices.filter(({ severity }) => severity !== 'success'));
  });

/** Zero reports are due 14 days after the half-year. "2026 / I" becomes "14.07.2026". */
export function deadline(period: string): string | undefined {
  const match = /^(\d{4}) \/ (I{1,2})$/.exec(period);
  if (!match) return undefined;
  return match[2] === 'I' ? `14.07.${match[1]}` : `14.01.${Number(match[1]) + 1}`;
}
