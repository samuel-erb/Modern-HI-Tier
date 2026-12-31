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

const CONFIRMED = { Einfügen: /erfolgreich .*(eingefügt|gespeichert)/, Stornieren: /erfolgreich .*storniert/ };

/**
 * Only an explicit confirmation counts. HI-Tier refuses some changes with a mere hint and words its
 * confirmations differently from page to page. So without an error or a known confirmation it is "uncertain".
 */
function readOutcome(page: Document, target: Target, action: keyof typeof CONFIRMED): Outcome {
  let notices: Notice[];
  try {
    notices = readNotices(page);
  } catch {
    throw new HitError('uncertain', [], 'answer not understood');
  }
  const texts = notices.flatMap((notice) => notice.texts);
  if (notices.some(({ severity }) => severity === 'question')) {
    const confirm = () => enqueue(() => press(page, target, 'Bestätigen', {}, action));
    return { state: 'question', texts, confirm };
  }
  if (notices.some(({ severity }) => severity === 'error')) throw new HitError('rejected', notices);
  if (texts.some((text) => CONFIRMED[action].test(text))) return { state: 'done' };
  throw new HitError('uncertain', notices);
}

/** Sends a change. If the answer is lost or unclear, it looks what HI-Tier has stored instead of sending twice. */
async function press(
  page: Document,
  target: Target,
  button: keyof typeof CONFIRMED | 'Bestätigen',
  values: Record<string, string | null>,
  action: keyof typeof CONFIRMED,
): Promise<Outcome> {
  try {
    return readOutcome(await pressV1(page, target.page, button, values), target, action);
  } catch (error) {
    if (!(error instanceof HitError) || error.kind !== 'uncertain') throw error;
    const stored = await find(target).catch(() => {
      throw error;
    });
    if ((stored !== undefined) === (action === 'Einfügen')) return { state: 'done' };
    throw error.notices.length > 0 ? new HitError('rejected', error.notices) : new HitError('network');
  }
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
    return press(form, target, 'Einfügen', values(form), 'Einfügen');
  });

export const cancelReport = (target: Target): Promise<Outcome> =>
  enqueue(async () => {
    const page = await find(target);
    if (!page) {
      throw new HitError('rejected', [{ severity: 'error', texts: ['Die Meldung ist bei HI-Tier nicht mehr vorhanden.'] }]);
    }
    return press(page, target, 'Stornieren', {}, 'Stornieren');
  });
