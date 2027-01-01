import { HitError } from './errors';
import { enqueue, uploadV1 } from './v1';
import { clean, readNotices } from './v1Page';
import { decode, encode } from './windows1252';

/** Reports HI-Tier accepts from a file, with the columns the file needs */
export const FILE_KINDS = [
  { code: '1', text: 'Zugang', columns: 'BNR15;LOM;ZUGA_DAT', example: '09 000 000 0001;DE 09 000 00001;31.12.2026' },
  { code: '2', text: 'Abgang', columns: 'BNR15;LOM;ABGA_DAT', example: '09 000 000 0001;DE 09 000 00001;31.12.2026' },
  { code: '3', text: 'Tod oder Verlust', columns: 'BNR15;LOM;TOD_DAT;TOD_ART', example: '09 000 000 0001;DE 09 000 00001;31.12.2026;VE' },
  { code: '11', text: 'Export', columns: 'BNR15;LOM;AUSF_DAT;LAND_ZIE', example: '09 000 000 0001;DE 09 000 00001;31.12.2026;AT' },
] as const;
export type FileKind = (typeof FILE_KINDS)[number];

export type FileAction = 'Einfügen' | 'Ändern' | 'Stornieren';

export interface Line {
  /** Position in the file of the user, counted from 1 */
  number: number;
  text: string;
}

export interface ReportFile {
  header: string;
  lines: Line[];
}

export interface Job {
  kind: FileKind;
  action: FileAction;
  ignoreColumns: boolean;
  file: ReportFile;
}

/** Spreadsheets save as UTF-8 or windows-1252, HI-Tier only understands the latter. */
export function readReportFile(bytes: ArrayBuffer): ReportFile {
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    text = decode(bytes);
  }
  const [header, ...lines] = text
    .split(/\r\n|\r|\n/)
    .map((line, i) => ({ number: i + 1, text: line.trim() }))
    // A spreadsheet writes empty rows as separators only.
    .filter((line) => /[^;\s]/.test(line.text));
  return { header: header?.text ?? '', lines };
}

const PAGE = 'l_upload1.asp';

const upload = (job: Job, button: FileAction | 'Testen', lines: Line[], confirmed: boolean) =>
  uploadV1(
    PAGE,
    button,
    {
      cboUplMeldung: job.kind.code,
      radUplForce: confirmed ? '1' : '0',
      // Hints, questions and errors, but not every success
      radUplShow: '1',
      radUplForm: '0',
      chkSpIgnorieren: job.ignoreColumns ? '1' : null,
      chkMitU2: null,
      cboCSVArt: '0',
    },
    'objDatei',
    new File([encode([job.file.header, ...lines.map(({ text }) => text), ''].join('\r\n'))], 'meldungen.csv', { type: 'text/csv' }),
  );

/** Lets HI-Tier check how the file is built. Nothing is stored. Throws what is wrong. */
export const checkReportFile = (job: Job): Promise<void> =>
  enqueue(async () => {
    const notices = readNotices(await upload(job, 'Testen', job.file.lines, false));
    const problems = notices
      .filter(({ severity }) => severity === 'error' || severity === 'question')
      .map((notice) => ({ ...notice, texts: notice.texts.filter((text) => !/^(Passendes Feld|Es wurde nur|Datei )/.test(text)) }));
    if (problems.length > 0) throw new HitError('rejected', problems);
    if (!notices.some(({ texts }) => texts.some((text) => text.startsWith('Testen der Daten')))) throw new HitError('unexpected', [], 'file not checked');
  });

export interface Remark {
  line: Line;
  /** saved: stored with a hint. question: stored only if confirmed. failed: not stored. */
  state: 'saved' | 'question' | 'failed';
  texts: string[];
}

export interface FileResult {
  saved: number;
  remarks: Remark[];
  /** Sending stopped early. Lines from here on are not sent, or with an uncertain error may be stored. */
  stopped?: { error: unknown; from: Line; to: Line };
}

/** Reads the answer to some lines. HI-Tier counts the header as line 1. */
export function readFileResult(page: Document, lines: Line[]): FileResult {
  const rows = [...page.querySelectorAll('tr')].filter((row) => !row.querySelector('table'));
  const count = (severity: number): number => {
    const row = rows.find(({ cells }) => clean(cells[0]?.textContent).startsWith(`${severity}: `));
    const value = clean(row?.cells[1]?.textContent);
    if (!/^\d+$/.test(value)) throw new HitError('unexpected', [], 'no statistics');
    return Number(value);
  };
  const saved = count(0) + count(1);
  const questions = count(2);
  const failed = count(3);

  const header = rows.find(({ cells }) => clean(cells[0]?.textContent) === 'Satz Nr');
  const remarks: Remark[] = [];
  for (const { cells } of header ? [...header.closest('table')!.rows].slice(header.rowIndex + 1) : []) {
    const first = clean(cells[0]?.textContent);
    if (/^\d+$/.test(first)) {
      const line = lines[Number(first) - 2];
      if (!line) throw new HitError('unexpected', [], 'unknown line');
      const answer = clean(cells[1]?.textContent);
      remarks.push({ line, state: /^(gespeichert|geändert|storniert)/.test(answer) ? 'saved' : answer === 'abgelehnt' ? 'question' : 'failed', texts: [] });
    } else if (first === '') {
      remarks.at(-1)?.texts.push(clean(cells[1]?.textContent));
    }
  }
  const number = (state: Remark['state']) => remarks.filter((remark) => remark.state === state).length;
  if (saved + questions + failed !== lines.length || number('question') !== questions || number('failed') !== failed) {
    throw new HitError('unexpected', [], 'statistics differ');
  }
  return { saved, remarks };
}

/** HI-Tier needs about a third of a second per line, so longer files are sent in parts. */
export const PART_SIZE = 50;

/** Never throws, because earlier parts may already be stored. */
export async function sendReportFile(job: Job, lines: Line[], confirmed: boolean, onProgress: (done: number) => void): Promise<FileResult> {
  const result: FileResult = { saved: 0, remarks: [] };
  for (let start = 0; start < lines.length; start += PART_SIZE) {
    const part = lines.slice(start, start + PART_SIZE);
    onProgress(start);
    try {
      const { saved, remarks } = await enqueue(async () => {
        const page = await upload(job, job.action, part, confirmed);
        try {
          return readFileResult(page, part);
        } catch {
          throw new HitError('uncertain');
        }
      });
      result.saved += saved;
      result.remarks.push(...remarks);
    } catch (error) {
      return { ...result, stopped: { error, from: part[0]!, to: part.at(-1)! } };
    }
  }
  return result;
}
