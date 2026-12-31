import { useState } from 'react';

/** Unsent input by address. Only in memory, so it is gone after signing out and never stored on the device. */
const drafts = new Map<string, unknown>();

/** State of a report form that survives leaving the form. */
export function useDraft<T>(initial: T) {
  const [key] = useState(() => location.hash);
  const [restored, setRestored] = useState(() => drafts.has(key));
  const [draft, setState] = useState<T>(() => (drafts.has(key) ? (drafts.get(key) as T) : initial));
  /** To be called when sending starts, so the same report is not offered again. */
  const forget = () => {
    drafts.delete(key);
    setRestored(false);
  };
  return {
    draft,
    restored,
    setDraft: (value: T) => {
      drafts.set(key, value);
      setState(value);
    },
    forget,
    startOver: (value: T = initial) => {
      forget();
      setState(value);
    },
  };
}
