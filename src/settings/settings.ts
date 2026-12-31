export const TEXT_SIZES = ['normal', 'large', 'largest'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export interface Settings {
  /** Official breed codes. The first one is the default. Undefined until the user has chosen. */
  breeds?: string[];
  textSize: TextSize;
  largeTargets: boolean;
}

export const DEFAULTS: Settings = { textSize: 'normal', largeTargets: false };

/** Accepts stored data and backup files. Anything unknown or damaged falls back to the default. */
export function parseSettings(value: unknown): Settings {
  if (typeof value !== 'object' || value === null) return DEFAULTS;
  const { breeds, textSize, largeTargets } = value as Record<string, unknown>;
  return {
    ...(Array.isArray(breeds)
      ? { breeds: [...new Set(breeds.filter((code): code is string => typeof code === 'string' && /^[A-Z]{1,5}$/.test(code)))] }
      : {}),
    textSize: TEXT_SIZES.find((size) => size === textSize) ?? DEFAULTS.textSize,
    largeTargets: largeTargets === true,
  };
}

const FORMAT = 'hi-tier-neu-einstellungen';

/** The backup contains no farm number, so it can be used for another farm, too. */
export const exportSettings = (settings: Settings): string => JSON.stringify({ format: FORMAT, version: 1, settings }, null, 2);

/** Returns undefined if the file is not a backup of this app. */
export function importSettings(text: string): Settings | undefined {
  try {
    const file = JSON.parse(text) as { format?: unknown; settings?: unknown } | null;
    return file?.format === FORMAT ? parseSettings(file.settings) : undefined;
  } catch {
    return undefined;
  }
}
