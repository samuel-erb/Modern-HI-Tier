import type { ReactNode } from 'react';
import { farbVariablen } from './farben';
import stil from './stil.css?inline';

/** Rahmen für alles, was die App zeigt: Farben, Grundstil und Schrift. */
export function Design({ children }: { children: ReactNode }) {
  return (
    <div className="app" lang="de">
      <style>{`:host { ${farbVariablen} }\n${stil}`}</style>
      {children}
    </div>
  );
}
