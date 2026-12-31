import { earTagKey } from '../design/parseEarTag';
import { cancelReport, fieldValue, sendReport, type Target } from './reporting';

export type Direction = 'arrival' | 'departure';

export interface Movement {
  direction: Direction;
  earTag: string;
  /** "31.12.2026" */
  date: string;
  /** Previous or next keeper, optional */
  partner: string;
}

const KIND: Record<Direction, string> = { arrival: '1', departure: '2' };

const target = ({ direction, earTag, date }: Movement): Target => ({
  page: 'l_beweg.asp',
  search: { radBewegungsart: KIND[direction], txtBewLom: earTag, txtBewdat: date },
  match: (page) => {
    // The keys are empty if nothing was found.
    if (fieldValue(page, 'txtKeyL') === '') return 'none';
    const kind = page.querySelector<HTMLInputElement>('input[name=radBewegungsart]:checked')?.value;
    const same = fieldValue(page, 'txtKeyD') === date && earTagKey(fieldValue(page, 'txtKeyL')) === earTagKey(earTag);
    return same && kind === KIND[direction] ? 'found' : 'other';
  },
});

export const sendMovement = (movement: Movement) =>
  sendReport(target(movement), () => ({ ...target(movement).search, txtAndererBnr12: movement.partner }));

export const cancelMovement = (movement: Movement) => cancelReport(target(movement));
