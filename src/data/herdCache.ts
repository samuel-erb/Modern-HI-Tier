const MAX_AGE_MS = 5 * 60_000;

let kept: { herd: Promise<unknown>; at: number } | undefined;

/** Every form needs the herd, so it is loaded once. Reports change it, see v1.ts. */
export function keepHerd<T>(load: () => Promise<T>): Promise<T> {
  if (!kept || Date.now() - kept.at > MAX_AGE_MS) {
    const entry = { herd: load(), at: Date.now() };
    kept = entry;
    entry.herd.catch(() => {
      if (kept === entry) kept = undefined;
    });
  }
  return kept.herd as Promise<T>;
}

export const forgetHerd = () => void (kept = undefined);
