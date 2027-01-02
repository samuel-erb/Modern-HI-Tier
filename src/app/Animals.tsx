import { birthHash } from './birthInput';
import { ScanAnimal } from './Scanner';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { type AnimalDetails, type Calving, type HealthStatus, loadAnimal, loadCalvings } from '../data/animal';
import { type Code, loadCodes } from '../data/codes';
import { timeSpan } from '../data/dates';
import { type Animal, loadPresentHerd } from '../data/herd';
import { EarTag } from '../design/EarTag';
import { Choice, Field, Select } from '../design/Field';
import { earTagKey } from '../design/parseEarTag';
import { useBreeds } from './Breeds';
import { calvingFacts } from './calvingFacts';
import { download } from './download';
import { animalHash, type Filter, select, type Sex, toCsv } from './herdList';
import { exitHash } from './ExitFlow';
import type { HerdOrder } from '../settings/settings';
import { updateSettings, useSettings } from '../settings/store';
import { lifeline } from './lifeline';
import { Pending, useLoaded } from './Loaded';
import { movementHash } from './movementInput';
import { replacementHash } from './ReplacementFlow';

const SEXES: { value: Sex; text: string }[] = [
  { value: '', text: 'Alle' },
  { value: 'W', text: 'Weiblich' },
  { value: 'M', text: 'Männlich' },
];
const ORDERS: { value: HerdOrder; text: string }[] = [
  { value: 'earTag', text: 'Ohrmarke' },
  { value: 'lastDigits', text: 'Letzte fünf Ziffern' },
  { value: 'youngest', text: 'Jüngste zuerst' },
  { value: 'oldest', text: 'Älteste zuerst' },
  { value: 'calvedLast', text: 'Letzte Kalbung, neueste zuerst' },
  { value: 'calvedFirst', text: 'Letzte Kalbung, älteste zuerst' },
];
/** Large herds stay fast if only the first animals are drawn. */
const PAGE_SIZE = 100;

const sexName = (sex: string) => ({ W: 'weiblich', M: 'männlich' })[sex] ?? sex;

const useSelectedTag = () =>
  useSyncExternalStore(
    (notify) => {
      addEventListener('hashchange', notify);
      return () => removeEventListener('hashchange', notify);
    },
    () => {
      const tag = /^#\/tiere\/([A-Z0-9]+)$/i.exec(location.hash)?.[1];
      return tag && earTagKey(tag);
    },
  );

/** The herd stays loaded while an animal is shown, so the way back is immediate. */
export function Animals() {
  const { herdOrder: savedOrder } = useSettings();
  const [attempt, setAttempt] = useState(1);
  const herd = useLoaded(String(attempt), loadPresentHerd);
  const [filter, setFilter] = useState<Omit<Filter, 'order'>>({ query: '', sex: '', breed: '' });
  const [chosenOrder, setChosenOrder] = useState<HerdOrder>();
  const order = chosenOrder ?? savedOrder;
  const [marked, setMarked] = useState<string[]>([]);
  const tag = useSelectedTag();

  function changeFilter({ order: next, ...rest }: Filter) {
    setFilter(rest);
    if (next === order) return;
    setChosenOrder(next);
    // Sorting works either way, it is only not remembered if saving fails.
    updateSettings((settings) => ({ ...settings, herdOrder: next })).catch(() => undefined);
  }

  if (tag) return <AnimalView key={tag} tag={tag} herd={herd.value ?? []} />;
  return (
    <section className="settings">
      <Pending loaded={herd} list>Bestand wird geladen …</Pending>
      {herd.error && (
        <button type="button" className="button-secondary" onClick={() => setAttempt(attempt + 1)}>
          Noch einmal versuchen
        </button>
      )}
      {herd.value && <HerdList animals={herd.value} filter={{ ...filter, order }} onFilter={changeFilter} marked={marked} setMarked={setMarked} />}
    </section>
  );
}

type HerdListProps = {
  animals: Animal[];
  filter: Filter;
  onFilter: (filter: Filter) => void;
  marked: string[];
  setMarked: (marked: string[]) => void;
};

function HerdList({ animals, filter, onFilter, marked, setMarked }: HerdListProps) {
  const { nameOf } = useBreeds();
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const active = [filter.sex, filter.breed, filter.order !== 'earTag'].filter(Boolean).length;
  const change = (part: Partial<Filter>) => {
    onFilter({ ...filter, ...part });
    setLimit(PAGE_SIZE);
  };
  const breeds = [...new Set(animals.map(({ breed }) => breed))].filter(Boolean).sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'de'));
  const selected = select(animals, filter);
  // A phone has room for one date, so it shows the one the list is sorted by.
  const byCalving = filter.order === 'calvedLast' || filter.order === 'calvedFirst';
  const bornClass = byCalving ? 'wide-only' : undefined;
  const calvingClass = byCalving ? undefined : 'wide-only';

  return (
    <>
      <ScanAnimal />
      <div className="filters">
        <Field
          name="animal-search"
          type="search"
          label="Tier suchen"
          hint="Ohrmarke oder ein Teil davon"
          inputMode="numeric"
          autoComplete="off"
          value={filter.query}
          onChange={(event) => change({ query: event.target.value })}
        />
        <button type="button" className="button-secondary narrow-only" aria-expanded={filtersOpen} onClick={() => setFiltersOpen(!filtersOpen)}>
          Filtern und sortieren{active > 0 && ` (${active} aktiv)`}
        </button>
      </div>
      <div className={filtersOpen ? 'filters' : 'filters wide-only'}>
        <Choice name="sex" label="Geschlecht" value={filter.sex} options={SEXES} onChoose={(sex) => change({ sex })} />
        <Select label="Rasse" value={filter.breed} onChoose={(breed) => change({ breed })}>
          <option value="">Alle Rassen</option>
          {breeds.map((code) => (
            <option key={code} value={code}>
              {nameOf(code)}
            </option>
          ))}
        </Select>
        <Select label="Reihenfolge" value={filter.order} onChoose={(order) => change({ order: order as HerdOrder })}>
          {ORDERS.map(({ value, text }) => (
            <option key={value} value={value}>
              {text}
            </option>
          ))}
        </Select>
        <button
          type="button"
          className="button-secondary"
          disabled={selected.length === 0}
          onClick={() => download('bestand.csv', 'text/csv;charset=utf-8', toCsv(selected, nameOf))}
        >
          Liste als CSV sichern
        </button>
      </div>
      <p role="status">
        {selected.length === animals.length ? `${animals.length} Tiere im Bestand` : `${selected.length} von ${animals.length} Tieren`}
      </p>
      {marked.length > 0 && (
        <div className="row selection">
          <a className="button" href={movementHash('departure', marked)}>
            {marked.length === 1 ? 'Abgang für 1 Tier melden' : `Abgang für ${marked.length} Tiere melden`}
          </a>
          <button type="button" className="button-text" onClick={() => setMarked([])}>
            Auswahl aufheben
          </button>
        </div>
      )}
      {selected.length > 0 && (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">
                <span className="visually-hidden">Auswahl</span>
              </th>
              <th scope="col">Ohrmarke</th>
              <th scope="col" className={bornClass}>
                Geboren
              </th>
              <th scope="col" className="wide-only">
                Geschlecht
              </th>
              <th scope="col" className="wide-only">
                Rasse
              </th>
              <th scope="col" className={calvingClass}>
                Kalbungen
              </th>
              <th scope="col" className="wide-only">
                Zugang
              </th>
            </tr>
          </thead>
          <tbody>
            {selected.slice(0, limit).map((animal) => (
              <tr key={animal.earTag}>
                <td>
                  <label className="checkbox">
                    <input
                      type="checkbox"
                      aria-label={`${animal.earTag} auswählen`}
                      checked={marked.includes(animal.earTag)}
                      onChange={(event) =>
                        setMarked(event.target.checked ? [...marked, animal.earTag] : marked.filter((other) => other !== animal.earTag))
                      }
                    />
                  </label>
                </td>
                <th scope="row">
                  <a href={animalHash(animal.earTag)}>
                    <EarTag number={animal.earTag} />
                  </a>
                </th>
                <td className={bornClass}>
                  {animal.born || <span className="muted">unbekannt</span>}
                  <span className="second-line">{timeSpan(animal.born)}</span>
                </td>
                <td className="wide-only">{sexName(animal.sex)}</td>
                <td className="wide-only">{nameOf(animal.breed)}</td>
                <td className={calvingClass}>
                  {animal.calvings}
                  {animal.lastCalving && <span className="second-line">zuletzt {animal.lastCalving}</span>}
                </td>
                <td className="wide-only">{animal.arrived}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {selected.length > limit && (
        <button type="button" className="button-secondary" onClick={() => setLimit(limit + PAGE_SIZE)}>
          Weitere Tiere zeigen
        </button>
      )}
    </>
  );
}

const EVENTS: Record<string, string> = { GEBURT: 'Geburt', ZUGANG: 'Zugang', ABGANG: 'Abgang', TOD: 'Tod', EXPORT: 'Export', IMPORT: 'Import' };

function AnimalView({ tag, herd }: { tag: string; herd: Animal[] }) {
  const details = useLoaded<AnimalDetails>(tag, () => loadAnimal(tag));
  const { nameOf } = useBreeds();
  const known = herd.find(({ earTag }) => earTagKey(earTag) === tag);
  const animal = known ?? details.value;
  const hasCalvings = animal !== undefined && (animal.sex === 'W' || (known?.calvings ?? 0) > 0);
  const calvings = useLoaded<Calving[]>(`${tag}-${hasCalvings}`, async () => (hasCalvings ? loadCalvings(tag) : []));
  const facts = calvings.value && calvingFacts(known, calvings.value);
  const last = facts?.last ?? known?.lastCalving;
  // Until the calves are known, a calving would wrongly look like one this farm must not see.
  const rows = lifeline(details.value?.life ?? [], calvings.value ?? [], calvings.value && known?.lastCalving);
  // An animal that died does not get any older.
  const died = known ? undefined : details.value?.life.find(({ kind }) => /^(TOD|SCHLACHT)/.test(kind))?.date;
  const age = animal && timeSpan(animal.born, died);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.closest('main')?.scrollTo(0, 0);
    title.current?.focus();
  }, []);

  return (
    <article className="settings">
      <p>
        <a href="#/tiere">Zurück zum Bestand</a>
      </p>
      <h2 ref={title} tabIndex={-1}>
        Tier {known?.earTag ?? tag}
      </h2>
      <div className="animal">
        <EarTag number={tag} large />
        {animal && (
          <dl className="facts">
            <dt>Geboren</dt>
            <dd>{animal.born || 'unbekannt'}</dd>
            {age && (
              <>
                <dt>{died ? 'Alter beim Tod' : 'Alter'}</dt>
                <dd>{age}</dd>
              </>
            )}
            <dt>Geschlecht</dt>
            <dd>{sexName(animal.sex) || 'unbekannt'}</dd>
            <dt>Rasse</dt>
            <dd>{nameOf(animal.breed) || 'unbekannt'}</dd>
            {hasCalvings && (
              <>
                <dt>Kälber</dt>
                <dd>{facts?.calves ?? (calvings.error ? 'unbekannt' : 'wird geladen …')}</dd>
              </>
            )}
            {last && (
              <>
                <dt>Letzte Kalbung</dt>
                <dd>
                  {last}
                  {timeSpan(last) && <span className="second-line">vor {timeSpan(last)?.replace(/(Tag|Monat|Jahr)e\b/g, '$1en')}</span>}
                </dd>
              </>
            )}
            {known?.mother && (
              <>
                <dt>Mutter</dt>
                <dd>
                  <a href={animalHash(known.mother)}>{known.mother}</a>
                </dd>
              </>
            )}
          </dl>
        )}
      </div>
      {known && (
        <div className="row">
          {known.sex === 'W' && (
            <a className="button" href={birthHash(known.earTag)}>
              Geburt melden
            </a>
          )}
          <a className="button-secondary" href={movementHash('departure', [known.earTag])}>
            Abgang melden
          </a>
          <a className="button-secondary" href={exitHash('death', known.earTag)}>
            Tod oder Verlust melden
          </a>
          <a className="button-secondary" href={replacementHash(known.earTag)}>
            Ohrmarke nachbestellen
          </a>
        </div>
      )}
      <Pending loaded={details} list>Lebenslauf wird geladen …</Pending>
      {hasCalvings && <Pending loaded={calvings}>Kalbungen werden geladen …</Pending>}
      {rows.length > 0 && (
        <>
          <h3>Lebenslauf</h3>
          <div className="scroll" role="region" aria-label="Lebenslauf" tabIndex={0}>
            <table className="table">
              <thead>
                <tr>
                  <th scope="col">Datum</th>
                  <th scope="col">Meldung</th>
                  <th scope="col" className="wide-only">
                    Betrieb
                  </th>
                  <th scope="col">Hinweis</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, i) =>
                  'event' in row ? (
                    <tr key={i}>
                      <td>{row.event.date}</td>
                      <th scope="row">{EVENTS[row.event.kind] ?? row.event.kind}</th>
                      <td className="nowrap wide-only">{row.event.farm}</td>
                      <td className={/^0\b/.test(row.event.severity) ? undefined : 'error'}>
                        {row.event.hint || row.event.severity}
                        <span className="second-line narrow-only">{row.event.farm}</span>
                      </td>
                    </tr>
                  ) : (
                    <tr key={i}>
                      <td>{row.date}</td>
                      <th scope="row">Kalbung</th>
                      <td className="nowrap wide-only">{row.farm}</td>
                      <td>
                        {row.calves.map(({ calf, sex, breed }) => (
                          <div key={calf} className="calf">
                            <a href={animalHash(calf)}>{calf}</a>
                            <span className="second-line">
                              {sexName(sex)}, {nameOf(breed)}
                            </span>
                          </div>
                        ))}
                        {row.calves.length === 0 && 'Das Kalb darf dein Betrieb nicht sehen.'}
                        <span className="second-line narrow-only">{row.farm}</span>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
      {details.value && (
        <>
          {details.value.health.length > 0 && (
            <>
              <h3>Gesundheit</h3>
              <Health statuses={details.value.health} />
            </>
          )}
        </>
      )}
    </article>
  );
}

function Health({ statuses }: { statuses: HealthStatus[] }) {
  const [codes, setCodes] = useState<Record<string, Code[]>>({});
  useEffect(() => {
    for (const set of new Set(statuses.map(({ codeSet }) => codeSet))) {
      // Without the list the code itself is shown.
      if (set) loadCodes(set).then((list) => setCodes((all) => ({ ...all, [set]: list })), () => undefined);
    }
  }, [statuses]);
  return (
    <div className="scroll" role="region" aria-label="Gesundheit" tabIndex={0}>
      <table className="table">
        <thead>
          <tr>
            <th scope="col">Krankheit</th>
            <th scope="col">Status</th>
            <th scope="col">Seit</th>
            <th scope="col">Untersucht</th>
            <th scope="col">Geimpft</th>
          </tr>
        </thead>
        <tbody>
          {statuses.map((status) => (
            <tr key={status.disease}>
              <th scope="row">{status.disease}</th>
              <td>{codes[status.codeSet ?? '']?.find(({ code }) => code === status.code)?.name ?? status.code}</td>
              <td>{status.since}</td>
              <td>{status.tested}</td>
              <td>{status.vaccinated}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
