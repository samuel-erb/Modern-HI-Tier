import { HitError, type Notice, type Severity } from './errors';

export const clean = (text: string | null | undefined): string => (text ?? '').replace(/\s+/g, ' ').trim();

export const isSignInPage = (doc: Document): boolean => doc.querySelector('[name=txtLogonPasswort]') !== null;

const severityOf = (heading: string): Severity => {
  const severity = SEVERITIES.find(([pattern]) => pattern.test(heading))?.[1];
  // An unknown kind of notice must not pass as success.
  if (!severity) throw new HitError('unexpected', [], 'unknown notice');
  return severity;
};

const SEVERITIES: [RegExp, Severity][] = [
  [/fehler/i, 'error'],
  [/nachfrage/i, 'question'],
  [/hinweis/i, 'hint'],
  // Instructions on how to fill in the page
  [/^wie geht/i, 'hint'],
  [/erfolgsmeldung/i, 'success'],
];

/** Reads the blocks V.1 introduces with "Es gibt 1 Hinweis:". The worst severity named counts. Newer pages have their own box for them. */
export function readNotices(doc: Document): Notice[] {
  const boxes = [...doc.querySelectorAll('.fehlerliste')].map((box) => ({
    severity: severityOf(clean(box.querySelector('strong')?.textContent)),
    texts: [...box.querySelectorAll(':scope > div')].map((item) => clean(item.textContent).replace(/^•\s*/, '')).filter(Boolean),
  }));
  const blocks = [...doc.querySelectorAll('a[name=FTXZ]')].map((anchor) => {
    const severity = severityOf(clean(anchor.textContent));
    const texts = [...(anchor.closest('p')?.querySelectorAll('font') ?? [])]
      .filter((font) => !font.closest('strong') && !font.parentElement?.closest('font'))
      .map((font) => clean(font.textContent))
      .filter(Boolean);
    return { severity, texts };
  });
  return [...boxes, ...blocks];
}

export interface Cell {
  text: string;
  /** Address of the first link, as written by V.1 */
  href?: string;
}

const isEmptyResult = (notices: Notice[]) => notices.some(({ texts }) => texts.some((text) => /^Keine |liegen noch keine Daten vor/.test(text)));

/**
 * Reads the list whose header contains the given columns, in any order, and returns one record per row.
 * If a heading spans several columns or appears again, the further ones are called "Name 2", "Name 3" and so on.
 * A missing list is only accepted as empty if HI-Tier says so, otherwise the page has changed.
 */
export function readRows<Column extends string>(doc: Document, columns: readonly Column[]): Record<Column, Cell>[] {
  for (const header of doc.querySelectorAll('tr')) {
    const headings = [...header.cells].flatMap((cell) => Array.from({ length: cell.colSpan }, () => clean(cell.textContent)));
    const names = headings.map((heading, i) => {
      const number = headings.slice(0, i + 1).filter((other) => other === heading).length;
      return heading + (number > 1 ? ` ${number}` : '');
    });
    const positions = columns.map((column) => names.indexOf(column));
    if (positions.includes(-1)) continue;

    const rows = [...(header.closest('table')?.rows ?? [])];
    return rows
      .slice(rows.indexOf(header) + 1)
      .filter((row) => row.cells.length === names.length && clean(row.textContent) !== '')
      .map((row) => {
        const cells = positions.map((position): Cell => {
          const cell = row.cells[position]!;
          const href = cell.querySelector('a[href]')?.getAttribute('href');
          return { text: clean(cell.textContent), ...(href ? { href } : {}) };
        });
        return Object.fromEntries(columns.map((column, i) => [column, cells[i]])) as Record<Column, Cell>;
      });
  }
  if (isEmptyResult(readNotices(doc))) return [];
  throw new HitError('unexpected', [], `list not found: ${columns.join(', ')}`);
}

/**
 * HI-Tier fills forms with earlier input, even when coming from the menu.
 * Everything visible is emptied, so nothing is sent that the user did not see. Fields in "keep" stay.
 */
export function emptied(form: HTMLFormElement | null | undefined, keep: string[] = []): Record<string, string | null> {
  const values: Record<string, string | null> = {};
  for (const field of form?.elements ?? []) {
    if (field instanceof HTMLSelectElement) values[field.name] = field.options[0]?.value ?? '';
    else if (field instanceof HTMLTextAreaElement) values[field.name] = '';
    else if (field instanceof HTMLInputElement && field.type === 'text') values[field.name] = '';
    else if (field instanceof HTMLInputElement && (field.type === 'radio' || field.type === 'checkbox')) values[field.name] = null;
  }
  for (const name of keep) delete values[name];
  return values;
}
