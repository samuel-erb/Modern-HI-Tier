import { earTagKey } from '../design/parseEarTag';
import { HitError } from './errors';
import { enqueue, openV1, pressV1 } from './v1';
import { readNotices } from './v1Page';

export type Direction = 'arrival' | 'departure';

export interface Movement {
  direction: Direction;
  earTag: string;
  /** "31.12.2026" */
  date: string;
  /** Previous or next keeper, optional */
  partner: string;
}

/** done: HI-Tier confirmed. question: HI-Tier wants a confirmation first, nothing is stored yet. */
export type Outcome = { state: 'done' } | { state: 'question'; texts: string[]; confirm: () => Promise<Outcome> };

const PAGE = 'l_beweg.asp';
const KIND: Record<Direction, string> = { arrival: '1', departure: '2' };

const keyFields = ({ direction, earTag, date }: Movement) => ({
  radBewegungsart: KIND[direction],
  txtBewLom: earTag,
  txtBewdat: date,
});

/**
 * Only an explicit confirmation counts. HI-Tier refuses some changes with a mere hint,
 * so a page without errors does not mean that anything was stored.
 */
export function readOutcome(page: Document, verb: 'eingefügt' | 'storniert'): Outcome {
  const notices = readNotices(page);
  const texts = notices.flatMap((notice) => notice.texts);
  if (notices.some(({ severity }) => severity === 'question')) {
    return {
      state: 'question',
      texts,
      confirm: () => enqueue(async () => readOutcome(await pressV1(page, PAGE, 'Bestätigen'), verb)),
    };
  }
  const failed = notices.some(({ severity }) => severity === 'error');
  if (!failed && texts.some((text) => new RegExp(`erfolgreich .*${verb}`).test(text))) return { state: 'done' };
  throw new HitError(notices.length > 0 ? 'rejected' : 'uncertain', notices);
}

async function openForm() {
  // See queryV1: HI-Tier only returns a clean form when coming from the menu.
  await openV1('menue.asp');
  return openV1(PAGE);
}

/** Returns the page of a stored report, or undefined if there is none. */
async function find(movement: Movement): Promise<Document | undefined> {
  const page = await pressV1(await openForm(), PAGE, 'Suchen', keyFields(movement));
  const value = (name: string) => page.querySelector<HTMLInputElement>(`input[name=${name}]`)?.value ?? '';
  const kind = page.querySelector<HTMLInputElement>('input[name=radBewegungsart]:checked')?.value;
  const found =
    value('txtKeyD') === movement.date && earTagKey(value('txtKeyL')) === earTagKey(movement.earTag) && kind === KIND[movement.direction];
  if (found) return page;
  // The keys are empty if nothing was found. Anything else would be a different report.
  if (value('txtKeyL') === '') return undefined;
  throw new HitError('unexpected', [], 'found a different report');
}

export const sendMovement = (movement: Movement): Promise<Outcome> =>
  enqueue(async () => {
    const form = await openForm();
    try {
      const page = await pressV1(form, PAGE, 'Einfügen', { ...keyFields(movement), txtAndererBnr12: movement.partner });
      return readOutcome(page, 'eingefügt');
    } catch (error) {
      if (!(error instanceof HitError) || error.kind !== 'uncertain') throw error;
      // The answer got lost, so look whether the report arrived instead of sending it twice.
      const stored = await find(movement).catch(() => {
        throw error;
      });
      if (stored) return { state: 'done' };
      throw new HitError('network');
    }
  });

export const cancelMovement = (movement: Movement): Promise<Outcome> =>
  enqueue(async () => {
    const page = await find(movement);
    if (!page) {
      throw new HitError('rejected', [{ severity: 'error', texts: ['Die Meldung ist bei HI-Tier nicht mehr vorhanden.'] }]);
    }
    return readOutcome(await pressV1(page, PAGE, 'Stornieren'), 'storniert');
  });
