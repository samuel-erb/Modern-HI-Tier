import atkinsonLicense from '@fontsource-variable/atkinson-hyperlegible-next/LICENSE?raw';
import barlowLicense from '@fontsource/barlow-condensed/LICENSE?raw';
import reactLicense from '../../node_modules/react/LICENSE?raw';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { type Area, catalog } from '../catalog/catalog';
import { areaHash, isTestSystem } from './address';
import { signOut } from '../data/session';
import { loadSettings } from '../settings/store';
import { Animals } from './Animals';
import { BirthFlow } from './BirthFlow';
import { birthHash, readBirthHash } from './birthInput';
import { ReplacementFlow, readReplacementHash } from './ReplacementFlow';
import { ExitFlow, exitHash, readExitHash } from './ExitFlow';
import { FarmArea } from './FarmArea';
import { Health } from './Health';
import { Medicines } from './Medicines';
import { MovementFlow } from './MovementFlow';
import { movementHash, readMovementHash } from './movementInput';
import { REPORT_FILE_HASH, ReportFileFlow } from './ReportFileFlow';
import { FeatureList } from './FeatureList';
import icon from '../design/icon.svg?inline';
import { FullScreen } from './FullScreen';
import { DraftList } from './DraftList';
import { ScanAnimal } from './Scanner';
import { Search } from './Search';
import { Settings } from './Settings';
import { Today } from './Today';

const AREAS: readonly Area[] = ['Heute', 'Tiere', 'Melden', 'Arzneimittel', 'Gesundheit', 'Betrieb'];
const SECONDARY_AREAS: readonly Area[] = ['Einstellungen', 'Hilfe'];
const ALL_AREAS = [...AREAS, ...SECONDARY_AREAS];

const NEW_ACTIONS = (
  <>
    <li>
      <a href={birthHash()}>Geburt</a>
    </li>
    <li>
      <a href={movementHash('departure')}>Abgang</a>
    </li>
    <li>
      <a href={movementHash('arrival')}>Zugang</a>
    </li>
    <li>
      <a href={exitHash('death')}>Tod oder Verlust</a>
    </li>
    <li>
      <a href={exitHash('export')}>Export</a>
    </li>
  </>
);

/** Areas with a new view. Below it, the classic pages stay reachable. */
const BUILT: readonly View[] = ['Heute', 'Tiere', 'Melden', 'Arzneimittel', 'Gesundheit', 'Betrieb', 'Einstellungen'];

type View = Area | 'Alle Funktionen' | 'Mehr';

/** On a phone the bar at the bottom has room for these, "Mehr" leads to the others. */
const PHONE_AREAS: readonly View[] = AREAS.slice(0, 3);
const MORE: readonly View[] = [...ALL_AREAS.slice(3), 'Alle Funktionen'];

const viewHash = (view: View) => (view === 'Alle Funktionen' ? '#/alle' : view === 'Mehr' ? '#/mehr' : areaHash(view));

function readView(): View {
  if (location.hash === '#/alle') return 'Alle Funktionen';
  if (location.hash === '#/mehr') return 'Mehr';
  // Below an area there may be details, for example #/tiere/DE0900000001.
  return ALL_AREAS.find((area) => `${location.hash}/`.startsWith(`${viewHash(area)}/`)) ?? 'Heute';
}

function onHashChange(notify: () => void) {
  addEventListener('hashchange', notify);
  return () => removeEventListener('hashchange', notify);
}

const useView = (): View => useSyncExternalStore(onHashChange, readView);
const useHash = (): string => useSyncExternalStore(onHashChange, () => location.hash);

const inArea = (area: Area) => catalog.filter((feature) => feature.area === area);

const CLASSIC_NOTE = (
  <p className="muted">
    Diese Funktionen öffnen noch die klassische Ansicht. Dort bringt dich „Zur neuen Ansicht“ unten rechts hierher zurück.
  </p>
);

function Content({ view }: { view: View }) {
  const hash = useHash();
  const movement = readMovementHash(hash);
  if (movement) return <MovementFlow key={hash} {...movement} />;
  const birth = readBirthHash(hash);
  if (birth) return <BirthFlow key={hash} {...birth} />;
  const exit = readExitHash(hash);
  if (exit) return <ExitFlow key={hash} {...exit} />;
  const replacement = readReplacementHash(hash);
  if (replacement) return <ReplacementFlow key={hash} {...replacement} />;
  if (hash === REPORT_FILE_HASH) return <ReportFileFlow />;
  if (view === 'Mehr') {
    return (
      <ul className="features more">
        {MORE.map((target) => (
          <li key={target}>
            <a href={viewHash(target)}>{target}</a>
          </li>
        ))}
      </ul>
    );
  }
  if (view === 'Alle Funktionen') {
    return (
      <>
        <p className="muted">
          Alle Seiten der klassischen Ansicht, auch die schon neu gebauten. Dort bringt dich „Zur neuen Ansicht“ unten rechts hierher zurück.
        </p>
        {ALL_AREAS.map((area) => (
          <section key={area}>
            <h2>{area}</h2>
            <FeatureList features={inArea(area)} />
          </section>
        ))}
      </>
    );
  }
  return (
    <>
      {view === 'Einstellungen' && <Settings />}
      {view === 'Tiere' && <Animals />}
      {view === 'Arzneimittel' && <Medicines />}
      {view === 'Gesundheit' && <Health />}
      {view === 'Betrieb' && <FarmArea />}
      {!BUILT.includes(view) && CLASSIC_NOTE}
      {view === 'Heute' && <ScanAnimal />}
      {view === 'Heute' && <DraftList />}
      {(view === 'Heute' || view === 'Melden') && (
        <section>
          <h2>Etwas melden</h2>
          <ul className="quick-actions">
            {NEW_ACTIONS}
            {view === 'Melden' && (
              <li>
                <a href={REPORT_FILE_HASH}>Aus Datei</a>
              </li>
            )}
          </ul>
        </section>
      )}
      {view === 'Heute' && <Today />}
      <section>
        {BUILT.includes(view) && (
          <>
            <h2>{view === 'Einstellungen' ? 'Bei HI-Tier gespeichert' : 'Weitere Funktionen'}</h2>
            {CLASSIC_NOTE}
          </>
        )}
        <FeatureList features={inArea(view)} onlyClassic={BUILT.includes(view)} />
        {BUILT.includes(view) && view !== 'Einstellungen' && (
          <p>
            <a href="#/alle">Alle Seiten der klassischen Ansicht</a>
          </p>
        )}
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
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => void loadSettings(), []);

  useEffect(() => {
    // A view with its own heading, like a report form, has already taken the focus.
    if ((title.current?.getRootNode() as ShadowRoot).activeElement?.matches('main h2')) return;
    title.current?.closest('main')?.scrollTo(0, 0);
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

  return (
    <FullScreen label="HI-Tier">
      <nav aria-label="Bereiche">
        <strong className="wide-only">
          <img src={icon} alt="" />
          HI-Tier
        </strong>
        {isTestSystem(location) && <span className="test-system wide-only">Testdatenbank</span>}
        <button type="button" className="button-secondary wide-only" onClick={() => setSearchOpen(true)}>
          Suchen
        </button>
        {AREAS.map((area, i) => navLink(area, area, i > 2 ? 'wide-only' : undefined))}
        <a href={viewHash('Mehr')} className="narrow-only" aria-current={PHONE_AREAS.includes(view) ? undefined : 'page'}>
          Mehr
        </a>
        <div className="wide-only">
          {navLink('Alle Funktionen')}
          {SECONDARY_AREAS.map((area) => navLink(area))}
          <button type="button" className="button-text" onClick={onClassic}>
            Klassische Ansicht
          </button>
          <button type="button" className="button-text" onClick={() => void signOut(document)}>
            Abmelden
          </button>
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
        <Content view={view} />
        <div className="narrow-only footer">
          <button type="button" className="button-text" onClick={onClassic}>
            Klassische Ansicht
          </button>
          <button type="button" className="button-text" onClick={() => void signOut(document)}>
            Abmelden
          </button>
        </div>
      </main>
      {searchOpen && <Search onClose={() => setSearchOpen(false)} />}
    </FullScreen>
  );
}
