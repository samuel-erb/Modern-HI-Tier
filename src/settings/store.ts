import { useSyncExternalStore } from 'react';
import { isTestSystem } from '../app/address';
import { currentFarm } from '../data/session';
import { DEFAULTS, parseSettings, type Settings } from './settings';

declare const GM:
  | { getValue(key: string): Promise<unknown>; setValue(key: string, value: string): Promise<void> }
  | undefined;

/** Script storage is shared by all HI-Tier servers. Browser storage only serves as a fallback. */
const storage =
  typeof GM === 'undefined'
    ? {
        read: async (key: string): Promise<unknown> => localStorage.getItem(key),
        write: async (key: string, value: string) => localStorage.setItem(key, value),
      }
    : { read: (key: string) => GM.getValue(key), write: (key: string, value: string) => GM.setValue(key, value) };

let current: Settings = DEFAULTS;
let loaded = false;
const listeners = new Set<() => void>();

function publish(settings: Settings) {
  current = settings;
  for (const listener of listeners) listener();
}

/** Separate for each farm and for the test system */
const storageKey = async () => `hi-tier-neu.settings.${isTestSystem(location) ? 'test' : 'live'}.${await currentFarm()}`;

async function read(key: string): Promise<Settings> {
  const stored = await storage.read(key);
  try {
    return typeof stored === 'string' ? parseSettings(JSON.parse(stored)) : DEFAULTS;
  } catch {
    return DEFAULTS;
  }
}

/** Keeps the defaults if the farm cannot be determined. Saving reports the problem. */
export async function loadSettings(): Promise<void> {
  try {
    const settings = await read(await storageKey());
    loaded = true;
    publish(settings);
  } catch {
    publish(DEFAULTS);
  }
}

/** Reads again before writing, because another tab may have saved in the meantime. */
export async function updateSettings(change: (settings: Settings) => Settings): Promise<void> {
  const key = await storageKey();
  const next = change(await read(key));
  await storage.write(key, JSON.stringify(next));
  publish(next);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const useSettings = (): Settings => useSyncExternalStore(subscribe, () => current);

/** False until the stored settings are known */
export const useSettingsLoaded = (): boolean => useSyncExternalStore(subscribe, () => loaded);
