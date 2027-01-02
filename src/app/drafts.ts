import { useSyncExternalStore } from 'react';
import { DRAFTS_KEY, knownFarm } from '../data/session';

type Drafts = Record<string, unknown>;

/**
 * Unsent input by the address of its form. A copy stays in this tab, so it survives signing in again after the session
 * expired. Signing out or closing the tab removes it, and another farm never gets to see it.
 */
let drafts: Drafts = {};
let restored = false;
const listeners = new Set<() => void>();

function readStored(farm: string): Drafts {
  try {
    const value = JSON.parse(sessionStorage.getItem(DRAFTS_KEY) ?? 'null') as { farm?: unknown; drafts?: unknown } | null;
    return value?.farm === farm && typeof value.drafts === 'object' && value.drafts !== null ? (value.drafts as Drafts) : {};
  } catch {
    return {};
  }
}

/** After a classic sign-in the farm becomes known a little later. Until then there is nothing to compare with. */
export function readDrafts(): Drafts {
  const farm = knownFarm();
  if (!restored && farm) {
    restored = true;
    drafts = { ...readStored(farm), ...drafts };
  }
  return drafts;
}

/** Leaving out the value removes the draft. */
export function writeDraft(key: string, value?: unknown): void {
  const { [key]: _, ...others } = readDrafts();
  drafts = value === undefined ? others : { ...others, [key]: value };
  const farm = knownFarm();
  if (farm) sessionStorage.setItem(DRAFTS_KEY, JSON.stringify({ farm, drafts }));
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useDrafts = (): Drafts => useSyncExternalStore(subscribe, readDrafts);

const NAMES: Record<string, string> = {
  geburt: 'Geburt',
  zugang: 'Zugang',
  abgang: 'Abgang',
  tod: 'Tod oder Verlust',
  export: 'Export',
  ohrmarke: 'Ohrmarke nachbestellen',
};

/** Describes the draft of a report, for example "Abgang: DE 09 000 00001 und 2 weitere". Undefined for other forms. */
export function draftTitle(key: string, draft: unknown): string | undefined {
  const name = NAMES[/^#\/melden\/([a-z]+)/.exec(key)?.[1] ?? ''];
  if (!name) return undefined;
  const { tags, calf, mother, earTag } = draft as { tags?: string[]; calf?: string; mother?: string; earTag?: string };
  const [first, ...others] = tags ?? [calf || mother || earTag || ''];
  return `${name}${first ? `: ${first}` : ''}${others.length > 0 ? ` und ${others.length} weitere` : ''}`;
}
