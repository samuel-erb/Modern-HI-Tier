import { useEffect, useRef, useState } from 'react';
import { errorText } from '../data/errors';

export interface Loaded<T> {
  value?: T;
  error?: string;
}

/** Loads again whenever the key changes and ignores late answers for earlier keys. */
export function useLoaded<T>(key: string, load: () => Promise<T>): Loaded<T> {
  const [state, setState] = useState<Loaded<T> & { key?: string }>({});
  const latest = useRef(load);
  latest.current = load;
  useEffect(() => {
    let active = true;
    latest.current().then(
      (value) => active && setState({ key, value }),
      (error: unknown) => active && setState({ key, error: errorText(error) }),
    );
    return () => void (active = false);
  }, [key]);
  return state.key === key ? state : {};
}

export function Pending({ loaded, children }: { loaded: Loaded<unknown>; children: string }) {
  if (loaded.error) {
    return (
      <p className="error" role="alert">
        {loaded.error}
      </p>
    );
  }
  return loaded.value === undefined ? <p role="status">{children}</p> : null;
}
