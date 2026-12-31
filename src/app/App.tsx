import { useState } from 'react';
import { Design } from '../design/Design';
import { featureForPage, isTestSystem, pageKind } from './address';
import { Shell } from './Shell';

/** Remembers the wish for the classic view, for this tab only. */
const STORAGE_KEY = 'hi-tier-neu.classic';

export function App() {
  const [classic, setClassic] = useState(() => sessionStorage.getItem(STORAGE_KEY) === '1');
  const kind = pageKind(location, document);
  if (kind === 'none') return null;

  const switchView = (on: boolean) => {
    if (on) sessionStorage.setItem(STORAGE_KEY, '1');
    else sessionStorage.removeItem(STORAGE_KEY);
    setClassic(on);
  };

  const menu = `${isTestSystem(location) ? '/HitTest' : '/HitCom'}/menue.asp`;
  const area = featureForPage(location)?.area ?? 'Heute';
  return (
    <Design>
      {kind === 'menu' && !classic && <Shell onClassic={() => switchView(true)} />}
      {kind === 'menu' && classic && (
        <button type="button" className="button way-back" onClick={() => switchView(false)}>
          Zur neuen Ansicht
        </button>
      )}
      {kind === 'classic' && (
        <a className="button way-back" href={`${menu}#/${area.toLowerCase()}`} onClick={() => switchView(false)}>
          Zur neuen Ansicht
        </a>
      )}
    </Design>
  );
}
