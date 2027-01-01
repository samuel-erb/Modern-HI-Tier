import { Fragment, useRef, useState, useSyncExternalStore } from 'react';
import { loadCodes } from '../data/codes';
import { DISEASES, loadFarmStatus, loadHerdHealth, type HerdHealth, type Result } from '../data/health';
import { EarTag } from '../design/EarTag';
import { Choice } from '../design/Field';
import { animalHash } from './herdList';
import { TestResults, Vaccinations } from './HealthReports';
import { Pending, useLoaded } from './Loaded';

const RESULTS: { value: Result; text: string }[] = [
  { value: 'conspicuous', text: 'Auffällig' },
  { value: 'none', text: 'Ohne Ergebnis' },
  { value: 'negative', text: 'Negativ' },
  { value: 'all', text: 'Alle' },
];
const PAGE_SIZE = 100;

const PARTS = [
  { hash: '#/gesundheit', text: 'Tiere', View: Herd },
  { hash: '#/gesundheit/befunde', text: 'Befunde', View: TestResults },
  { hash: '#/gesundheit/impfungen', text: 'Impfungen', View: Vaccinations },
  { hash: '#/gesundheit/betrieb', text: 'Betrieb', View: Farm },
];

const usePart = () =>
  useSyncExternalStore(
    (notify) => {
      addEventListener('hashchange', notify);
      return () => removeEventListener('hashchange', notify);
    },
    () => PARTS.find(({ hash }) => hash === location.hash)?.hash ?? PARTS[0]!.hash,
  );

/** A part loads when it is first opened and then keeps its choices and its list. */
export function Health() {
  const current = usePart();
  const opened = useRef(new Set<string>());
  opened.current.add(current);
  return (
    <section className="settings">
      <div role="navigation" className="parts" aria-label="Gesundheit">
        {PARTS.map(({ hash, text }) => (
          <a key={hash} href={hash} aria-current={hash === current ? 'page' : undefined}>
            {text}
          </a>
        ))}
      </div>
      {PARTS.filter(({ hash }) => opened.current.has(hash)).map(({ hash, View }) => (
        <div key={hash} className="settings" hidden={hash !== current}>
          <View />
        </div>
      ))}
    </section>
  );
}

function Farm() {
  const status = useLoaded('status', loadFarmStatus);
  return (
    <>
      <h2>Status des Betriebs</h2>
      <Pending loaded={status}>Status wird geladen …</Pending>
      {status.value?.every(({ result }) => result === undefined) ? (
        <p>
          Für deinen Betrieb berechnet HI-Tier keinen Status zu BHV1, Brucellose, Leukose und BVD. Das muss dein Veterinäramt erst
          freischalten.
        </p>
      ) : (
        status.value && (
          <dl className="facts">
            {status.value.map(({ title, result, calculated, facts = [] }) => (
              <Fragment key={title}>
                <dt>{title.replace('-Betriebsstatus', '')}</dt>
                <dd>
                  {result === 'other' ? 'Siehe „Status des Betriebs“ in der klassischen Ansicht' : result ? <strong>{result}</strong> : 'Wird nicht berechnet'}
                  {calculated && <span className="second-line">Berechnet am {calculated.replace('/', ' um ')} Uhr</span>}
                  {facts.length > 0 && (
                    <ul className="plain">
                      {facts.map(([label, value], i) => (
                        <li key={i}>
                          <span className="muted">{label}:</span> {value}
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </Fragment>
            ))}
          </dl>
        )
      )}
    </>
  );
}

function Herd() {
  const [disease, setDisease] = useState(DISEASES[0]!.value);
  const [result, setResult] = useState<Result>('conspicuous');
  const [limit, setLimit] = useState(PAGE_SIZE);
  // Going back to an earlier choice is immediate.
  const seen = useRef(new Map<string, HerdHealth>());
  const key = `${disease}-${result}`;
  const herd = useLoaded(key, async () => {
    const value = seen.current.get(key) ?? (await loadHerdHealth(disease, result));
    seen.current.set(key, value);
    return value;
  });
  const codeSet = herd.value?.codeSet;
  // Without the list the code itself is shown.
  const codes = useLoaded(codeSet ?? '', async () => (codeSet ? loadCodes(codeSet) : []));
  const nameOf = (code: string) => codes.value?.find((entry) => entry.code === code)?.name ?? code;
  const animals = herd.value?.animals ?? [];
  const name = DISEASES.find(({ value }) => value === disease)?.text;

  return (
    <>
      <h2>Tiere nach Ergebnis</h2>
      <Choice name="disease" label="Krankheit" value={disease} options={DISEASES} onChoose={(value) => (setDisease(value), setLimit(PAGE_SIZE))} />
      <Choice name="result" label="Ergebnis" value={result} options={RESULTS} onChoose={(value) => (setResult(value), setLimit(PAGE_SIZE))} />
      <Pending loaded={herd} list>Ergebnisse werden geladen …</Pending>
      {herd.value && (
        <p role="status">
          {animals.length === 0 && result === 'conspicuous'
            ? `Kein Tier mit positivem oder unklarem Ergebnis für ${name}. Noch nicht untersuchte Tiere stehen unter „Ohne Ergebnis“.`
            : `${animals.length} von ${herd.value.total} Tieren`}
        </p>
      )}
      {animals.length > 0 && (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Ohrmarke</th>
              <th scope="col">Ergebnis</th>
              <th scope="col" className="wide-only">
                Untersucht
              </th>
              <th scope="col" className="wide-only">
                Geimpft
              </th>
            </tr>
          </thead>
          <tbody>
            {animals.slice(0, limit).map(({ earTag, code, since, tested, vaccinated }) => (
              <tr key={earTag}>
                <th scope="row">
                  <a href={animalHash(earTag)}>
                    <EarTag number={earTag} />
                  </a>
                </th>
                <td>
                  {code ? nameOf(code) : <span className="muted">ohne</span>}
                  {since && <span className="second-line">seit {since}</span>}
                </td>
                <td className="wide-only">{tested}</td>
                <td className="wide-only">{vaccinated}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {animals.length > limit && (
        <button type="button" className="button-secondary" onClick={() => setLimit(limit + PAGE_SIZE)}>
          Weitere Tiere zeigen
        </button>
      )}
    </>
  );
}
