import atkinsonLicense from '@fontsource-variable/atkinson-hyperlegible-next/LICENSE?raw';
import barlowLicense from '@fontsource/barlow-condensed/LICENSE?raw';
import reactLicense from '../../node_modules/react/LICENSE?raw';
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import { type Area, catalog } from '../catalog/catalog';
import { classicUrl, isTestSystem } from './address';
import { FeatureLink, FeatureList } from './FeatureList';
import { Search } from './Search';

const AREAS: readonly Area[] = ['Heute', 'Tiere', 'Melden', 'Arzneimittel', 'Gesundheit', 'Betrieb'];
const SECONDARY_AREAS: readonly Area[] = ['Einstellungen', 'Hilfe'];
const ALL_AREAS = [...AREAS, ...SECONDARY_AREAS];
const QUICK_ACTIONS = ['birth', 'movement', 'death', 'export'];

type View = Area | 'Alle Funktionen';

const viewHash = (view: View) => (view === 'Alle Funktionen' ? '#/alle' : `#/${view.toLowerCase()}`);

function readView(): View {
  if (location.hash === '#/alle') return 'Alle Funktionen';
  return ALL_AREAS.find((area) => viewHash(area) === location.hash) ?? 'Heute';
}

function useView(): View {
  return useSyncExternalStore((notify) => {
    addEventListener('hashchange', notify);
    return () => removeEventListener('hashchange', notify);
  }, readView);
}

const inArea = (area: Area) => catalog.filter((feature) => feature.area === area);

function Content({ view }: { view: View }) {
  if (view === 'Alle Funktionen') {
    return ALL_AREAS.map((area) => (
      <section key={area}>
        <h2>{area}</h2>
        <FeatureList features={inArea(area)} />
      </section>
    ));
  }
  return (
    <>
      {view === 'Heute' && (
        <section>
          <h2>Etwas melden</h2>
          <ul className="quick-actions">
            {QUICK_ACTIONS.map((id) => (
              <li key={id}>
                <FeatureLink feature={catalog.find((feature) => feature.id === id)!} />
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        {view === 'Heute' && <h2>Nachsehen</h2>}
        <FeatureList features={inArea(view)} />
      </section>
      {view === 'Hilfe' && (
        <details>
          <summary>Lizenzen der eingebauten Schriften und Bibliotheken</summary>
          <pre>{[atkinsonLicense, barlowLicense, reactLicense].join('\n\n')}</pre>
        </details>
      )}
    </>
  );
}

export function Shell({ onClassic }: { onClassic: () => void }) {
  const view = useView();
  const [searchOpen, setSearchOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  // A modal dialog makes the original page behind it inert without touching its HTML.
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  useEffect(() => {
    dialog.current?.querySelector('main')?.scrollTo(0, 0);
    title.current?.focus();
  }, [view]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    addEventListener('keydown', onKey);
    return () => removeEventListener('keydown', onKey);
  }, []);

  const navLink = (target: View, name: string = target, className?: string) => (
    <a key={target} href={viewHash(target)} className={className} aria-current={view === target ? 'page' : undefined}>
      {name}
    </a>
  );
  const logout = catalog.find((feature) => feature.id === 'logout')!;

  return (
    <dialog
      ref={dialog}
      className="shell"
      aria-label="HI-Tier neu"
      // Escape must not close the app, not even when pressed repeatedly.
      onKeyDown={(e) => e.key === 'Escape' && !searchOpen && e.preventDefault()}
      onCancel={(e) => e.preventDefault()}
    >
      <nav aria-label="Bereiche">
        <strong className="wide-only">HI-Tier neu</strong>
        {isTestSystem(location) && <span className="test-system wide-only">Testdatenbank</span>}
        <button type="button" className="button-secondary wide-only" onClick={() => setSearchOpen(true)}>
          Suchen
        </button>
        {AREAS.map((area, i) => navLink(area, area, i > 2 ? 'wide-only' : undefined))}
        <a href="#/alle" className="narrow-only" aria-current={ALL_AREAS.indexOf(view as Area) < 3 && view !== 'Alle Funktionen' ? undefined : 'page'}>
          Mehr
        </a>
        <div className="wide-only">
          {navLink('Alle Funktionen')}
          {SECONDARY_AREAS.map((area) => navLink(area))}
          <button type="button" className="button-text" onClick={onClassic}>
            Klassische Ansicht
          </button>
          <a href={classicUrl('logoff.asp', logout, location).href}>Abmelden</a>
        </div>
      </nav>
      <main>
        <header>
          <div>
            {isTestSystem(location) && <span className="test-system narrow-only">Testdatenbank</span>}
            <h1 ref={title} tabIndex={-1}>
              {view}
            </h1>
          </div>
          <button type="button" className="button-secondary narrow-only" onClick={() => setSearchOpen(true)}>
            Suchen
          </button>
        </header>
        <p className="muted">
          Diese Funktionen öffnen noch die klassische Ansicht. Dort bringt dich „Zur neuen Ansicht“ unten rechts hierher zurück.
        </p>
        <Content view={view} />
        <div className="narrow-only footer">
          <button type="button" className="button-text" onClick={onClassic}>
            Klassische Ansicht
          </button>
          <a href={classicUrl('logoff.asp', logout, location).href}>Abmelden</a>
        </div>
      </main>
      {searchOpen && <Search onClose={() => setSearchOpen(false)} />}
    </dialog>
  );
}
