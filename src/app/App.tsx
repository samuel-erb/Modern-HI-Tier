import { type CSSProperties, type ReactNode, useEffect, useState, useSyncExternalStore } from 'react';
import { endRestSession } from '../data/session';
import { Design } from '../design/Design';
import { pageKind, wayBack } from './address';
import { ExpiryWarning } from './ExpiryWarning';
import { Home } from './Home';
import { Shell } from './Shell';
import { SignIn } from './SignIn';

/** Remembers the wish for the classic view, for this tab only. */
const STORAGE_KEY = 'hi-tier-neu.classic';

function onResize(notify: () => void) {
  addEventListener('resize', notify);
  return () => removeEventListener('resize', notify);
}

/** How much smaller than intended the classic pages appear. Phones shrink them until they fit, computers do not. */
function readShrinkage(): number {
  const sides = [screen.width, screen.height];
  const width = matchMedia('(orientation: landscape)').matches ? Math.max(...sides) : Math.min(...sides);
  return Math.max(1, document.documentElement.clientWidth / (width || Infinity));
}

/** Keeps what the app shows above a classic page readable on phones. */
function OverClassic({ children }: { children: ReactNode }) {
  const zoom = useSyncExternalStore(onResize, readShrinkage);
  return <div style={{ zoom, '--zoom': zoom } as CSSProperties}>{children}</div>;
}

export function App() {
  const [classic, setClassic] = useState(() => sessionStorage.getItem(STORAGE_KEY) === '1');
  const [kind] = useState(() => pageKind(location, document));

  // HI-Tier asks for the PIN, so whatever session the browser still remembers is over.
  useEffect(() => {
    if (kind === 'login') void endRestSession();
  }, [kind]);

  if (kind === 'none') return null;
  if (kind === 'home') {
    return (
      <Design>
        <Home />
      </Design>
    );
  }

  const switchView = (on: boolean) => {
    if (on) sessionStorage.setItem(STORAGE_KEY, '1');
    else sessionStorage.removeItem(STORAGE_KEY);
    setClassic(on);
  };

  const signedIn = document.querySelector('a[href*="logoff.asp" i]') !== null && kind !== 'login';
  const warning = signedIn && <ExpiryWarning />;
  const covered = kind !== 'classic' && !classic;
  return (
    <Design>
      {covered ? (
        <>
          {kind === 'login' ? <SignIn onClassic={() => switchView(true)} /> : <Shell onClassic={() => switchView(true)} />}
          {warning}
        </>
      ) : (
        <OverClassic>
          {kind === 'classic' ? (
            <a className="button way-back" href={wayBack(location)} onClick={() => switchView(false)}>
              Zur neuen Ansicht
            </a>
          ) : (
            <button type="button" className="button way-back" onClick={() => switchView(false)}>
              Zur neuen Ansicht
            </button>
          )}
          {warning}
        </OverClassic>
      )}
    </Design>
  );
}
