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

/** Changes the value once it is there */
export const mapLoaded = <T, U>({ value, error }: Loaded<T>, change: (value: T) => U): Loaded<U> => ({
  ...(value === undefined ? {} : { value: change(value) }),
  ...(error === undefined ? {} : { error }),
});

type PendingProps = {
  loaded: Loaded<unknown>;
  children: string;
  /** Shows the outline of a list, for places where one will appear */
  list?: boolean;
};

export function Pending({ loaded, children, list }: PendingProps) {
  if (loaded.error) {
    return (
      <p className="error" role="alert">
        {loaded.error}
      </p>
    );
  }
  if (loaded.value !== undefined) return null;
  return (
    <div className="pending">
      <p role="status">{children}</p>
      {list && (
        <div className="placeholder" aria-hidden="true">
          {[1, 2, 3, 4].map((row) => (
            <div key={row}>
              <span />
              <span />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
