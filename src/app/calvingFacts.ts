import type { Calving } from '../data/animal';
import { sortableDate } from '../data/dates';
import type { Animal } from '../data/herd';

export interface CalvingFacts {
  calves: string;
  /** Undefined if no calving is known */
  last?: string;
}

/**
 * The register counts calvings, the birth reports list calves, but only those this farm may see.
 * If the register knows of more calvings, the number of calves is a minimum.
 */
export function calvingFacts(known: Pick<Animal, 'calvings' | 'lastCalving'> | undefined, calves: Calving[]): CalvingFacts {
  const dates = new Set(calves.map(({ born }) => born));
  const calvings = known?.calvings ?? 0;
  const incomplete = calvings > dates.size;
  const count = Math.max(calves.length, calvings);
  const last = [...dates, known?.lastCalving ?? ''].filter(Boolean).sort((a, b) => sortableDate(b).localeCompare(sortableDate(a)))[0];
  return { calves: count === 0 ? 'keine bekannt' : `${incomplete ? 'mindestens ' : ''}${count}`, ...(last ? { last } : {}) };
}
