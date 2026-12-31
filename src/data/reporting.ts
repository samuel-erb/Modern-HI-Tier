import { HitError, type Notice } from './errors';
import { enqueue, openV1, pressV1 } from './v1';
import { readNotices } from './v1Page';

/** done: HI-Tier confirmed. question: HI-Tier wants a confirmation first, nothing is stored yet. */
export type Outcome = { state: 'done' } | { state: 'question'; texts: string[]; confirm: () => Promise<Outcome> };

/** How one report is found in its V.1 form */
export interface Target {
  page: string;
  search: Record<string, string>;
  /** Whether the page shows this report, nothing, or a different one */
  match: (page: Document) => 'found' | 'none' | 'other';
}

export const fieldValue = (page: Document, name: string) =>
  page.querySelector<HTMLInputElement>(`input[name=${name}]`)?.value ?? '';

/**
 * Only an explicit confirmation counts. HI-Tier refuses some changes with a mere hint,
 * so a page without errors does not mean that anything was stored.
 */
function readOutcome(page: Document, name: string, verb: 'eingefügt' | 'storniert'): Outcome {
  let notices: Notice[];
  try {
    notices = readNotices(page);
  } catch {
    // The report was sent, so an answer the app cannot read must not look like a failure.
    throw new HitError('uncertain', [], 'answer not understood');
  }
  const texts = notices.flatMap((notice) => notice.texts);
  if (notices.some(({ severity }) => severity === 'question')) {
    return {
      state: 'question',
      texts,
      confirm: () => enqueue(async () => readOutcome(await pressV1(page, name, 'Bestätigen'), name, verb)),
    };
  }
  const failed = notices.some(({ severity }) => severity === 'error');
  if (!failed && texts.some((text) => new RegExp(`erfolgreich .*${verb}`).test(text))) return { state: 'done' };
  throw new HitError(notices.length > 0 ? 'rejected' : 'uncertain', notices);
}

async function openForm(page: string) {
  // See queryV1: HI-Tier only returns a clean form when coming from the menu.
  await openV1('menue.asp');
  return openV1(page);
}

/** Returns the page of a stored report, or undefined if there is none. */
async function find({ page, search, match }: Target): Promise<Document | undefined> {
  const result = await pressV1(await openForm(page), page, 'Suchen', search);
  const state = match(result);
  if (state === 'other') throw new HitError('unexpected', [], 'found a different report');
  return state === 'found' ? result : undefined;
}

/** The values may depend on the choices the form offers. */
export const sendReport = (target: Target, values: (form: Document) => Record<string, string | null>): Promise<Outcome> =>
  enqueue(async () => {
    const form = await openForm(target.page);
    try {
      return readOutcome(await pressV1(form, target.page, 'Einfügen', values(form)), target.page, 'eingefügt');
    } catch (error) {
      if (!(error instanceof HitError) || error.kind !== 'uncertain') throw error;
      // The answer got lost, so look whether the report arrived instead of sending it twice.
      const stored = await find(target).catch(() => {
        throw error;
      });
      if (stored) return { state: 'done' };
      throw new HitError('network');
    }
  });

export const cancelReport = (target: Target): Promise<Outcome> =>
  enqueue(async () => {
    const page = await find(target);
    if (!page) {
      throw new HitError('rejected', [{ severity: 'error', texts: ['Die Meldung ist bei HI-Tier nicht mehr vorhanden.'] }]);
    }
    return readOutcome(await pressV1(page, target.page, 'Stornieren'), target.page, 'storniert');
  });
