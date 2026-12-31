import type { ReactNode } from 'react';
import { colorVariables } from './colors';
import styles from './styles.css?inline';

/** Wraps everything the app shows: colors, base styles and font. */
export function Design({ children }: { children: ReactNode }) {
  return (
    <div className="app" lang="de">
      <style>{`:host { ${colorVariables} }\n${styles}`}</style>
      {children}
    </div>
  );
}
