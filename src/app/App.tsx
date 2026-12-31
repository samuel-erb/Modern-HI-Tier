import { useEffect, useState } from 'react';
import { endRestSession } from '../data/session';
import { Design } from '../design/Design';
import { pageKind, wayBack } from './address';
import { ExpiryWarning } from './ExpiryWarning';
import { Shell } from './Shell';
import { SignIn } from './SignIn';

/** Remembers the wish for the classic view, for this tab only. */
const STORAGE_KEY = 'hi-tier-neu.classic';

export function App() {
  const [classic, setClassic] = useState(() => sessionStorage.getItem(STORAGE_KEY) === '1');
  const [kind] = useState(() => pageKind(location, document));

  // HI-Tier asks for the PIN, so whatever session the browser still remembers is over.
  useEffect(() => {
    if (kind === 'login') void endRestSession();
  }, [kind]);

  if (kind === 'none') return null;

  const switchView = (on: boolean) => {
    if (on) sessionStorage.setItem(STORAGE_KEY, '1');
    else sessionStorage.removeItem(STORAGE_KEY);
    setClassic(on);
  };

  const signedIn = document.querySelector('a[href*="logoff.asp" i]') !== null && kind !== 'login';
  return (
    <Design>
      {kind === 'classic' ? (
        <a className="button way-back" href={wayBack(location)} onClick={() => switchView(false)}>
          Zur neuen Ansicht
        </a>
      ) : classic ? (
        <button type="button" className="button way-back" onClick={() => switchView(false)}>
          Zur neuen Ansicht
        </button>
      ) : kind === 'login' ? (
        <SignIn onClassic={() => switchView(true)} />
      ) : (
        <Shell onClassic={() => switchView(true)} />
      )}
      {signedIn && <ExpiryWarning />}
    </Design>
  );
}
