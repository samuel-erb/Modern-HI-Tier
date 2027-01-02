import type { Calving, LifeEvent } from '../data/animal';
import { sortableDate } from '../data/dates';

export type LifeRow = { event: LifeEvent } | { date: string; farm: string; calves: Calving[] };

const LEAVING = /^(ABGANG|TOD|EXPORT|SCHLACHT)/;

/**
 * Puts the calvings of an animal between its own reports. Calves born on the same day share a row.
 * The register may know the last calving although this farm must not see the calf, for example of a bought cow.
 */
export function lifeline(life: LifeEvent[], calvings: Calving[], lastCalving?: string): LifeRow[] {
  const dates = [...new Set([...calvings.map(({ born }) => born), ...(lastCalving ? [lastCalving] : [])])];
  const rows: LifeRow[] = life.map((event) => ({ event }));
  const dateOf = (row: LifeRow) => sortableDate('event' in row ? row.event.date : row.date);
  for (const date of dates.sort((a, b) => sortableDate(a).localeCompare(sortableDate(b)))) {
    const calves = calvings.filter(({ born }) => born === date);
    const day = sortableDate(date);
    // The reports of HI-Tier keep their order. On the day an animal leaves for good, it calved before.
    const last = rows.at(-1);
    const leavesThatDay = last && 'event' in last && LEAVING.test(last.event.kind) && dateOf(last) === day;
    const next = rows.findIndex((row) => dateOf(row) > day);
    const position = next !== -1 ? next : leavesThatDay ? rows.length - 1 : rows.length;
    rows.splice(position, 0, { date, farm: calves[0]?.farm ?? '', calves });
  }
  return rows;
}
