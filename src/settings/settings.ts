export const TEXT_SIZES = ['normal', 'large', 'largest'] as const;
export type TextSize = (typeof TEXT_SIZES)[number];

export const APPEARANCES = ['auto', 'light', 'dark'] as const;
export type Appearance = (typeof APPEARANCES)[number];

export const HERD_ORDERS = ['earTag', 'lastDigits', 'youngest', 'oldest', 'calvedLast', 'calvedFirst'] as const;
export type HerdOrder = (typeof HERD_ORDERS)[number];

/** Ages in months from which a heifer can be offered as a mother, 12 to 36 */
export const MOTHER_AGES = Array.from({ length: 25 }, (_, index) => index + 12);

export interface Settings {
  /** Official breed codes. The first one is the default. Undefined until the user has chosen. */
  breeds?: string[];
  textSize: TextSize;
  largeTargets: boolean;
  appearance: Appearance;
  /** The order last chosen for the herd */
  herdOrder: HerdOrder;
  /** Heifers of at least this age in months are offered as mothers */
  motherAge: number;
}

/** Heifers usually calve at two years or later. 18 months is early enough not to miss an unplanned calving. */
export const DEFAULTS: Settings = { textSize: 'normal', largeTargets: false, appearance: 'auto', herdOrder: 'earTag', motherAge: 18 };

/** Accepts stored data and backup files. Anything unknown or damaged falls back to the default. */
export function parseSettings(value: unknown): Settings {
  if (typeof value !== 'object' || value === null) return DEFAULTS;
  const { breeds, textSize, largeTargets, appearance, herdOrder, motherAge } = value as Record<string, unknown>;
  return {
    ...(Array.isArray(breeds)
      ? { breeds: [...new Set(breeds.filter((code): code is string => typeof code === 'string' && /^[A-Z]{1,5}$/.test(code)))] }
      : {}),
    textSize: TEXT_SIZES.find((size) => size === textSize) ?? DEFAULTS.textSize,
    largeTargets: largeTargets === true,
    appearance: APPEARANCES.find((one) => one === appearance) ?? DEFAULTS.appearance,
    herdOrder: HERD_ORDERS.find((one) => one === herdOrder) ?? DEFAULTS.herdOrder,
    motherAge: MOTHER_AGES.find((months) => months === motherAge) ?? DEFAULTS.motherAge,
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
