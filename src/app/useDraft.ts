import { useState } from 'react';
import { readDrafts, writeDraft } from './drafts';

/** State of a report form that survives leaving the form and signing in again. */
export function useDraft<T extends object>(initial: T) {
  const [key] = useState(() => location.hash);
  const [restored, setRestored] = useState(() => key in readDrafts());
  // An older version of the app may have stored fewer fields.
  const [draft, setState] = useState<T>(() => ({ ...initial, ...(readDrafts()[key] as Partial<T> | undefined) }));
  const forget = () => {
    writeDraft(key);
    setRestored(false);
  };
  return {
    draft,
    restored,
    setDraft: (value: T) => {
      writeDraft(key, value);
      setState(value);
    },
    /** To be called when sending starts, so the same report is not offered again. */
    forget,
    /** To be called if HI-Tier certainly has not stored the report. */
    keep: (value: T = draft) => writeDraft(key, value),
    startOver: (value: T = initial) => {
      forget();
      setState(value);
    },
  };
}
