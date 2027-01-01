import type { ReactNode } from 'react';
import { useSettings } from '../settings/store';
import { colorRules } from './colors';
import styles from './styles.css?inline';

/** Wraps everything the app shows: colors, base styles and font. */
export function Design({ children }: { children: ReactNode }) {
  const settings = useSettings();
  return (
    <div className="app" lang="de" data-appearance={settings.appearance} data-text={settings.textSize} data-targets={settings.largeTargets ? 'large' : undefined}>
      <style>{`${colorRules}\n${styles}`}</style>
      {children}
    </div>
  );
}
