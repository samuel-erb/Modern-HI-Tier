import { type ReactNode, useRef, useState } from 'react';
import { loadCodes } from '../data/codes';
import { loadHerdVaccinations, loadTestResults, loadVaccinations, type Period } from '../data/healthReports';
import { EarTag } from '../design/EarTag';
import { Choice } from '../design/Field';
import { animalHash } from './herdList';
import { type Loaded, Pending, useLoaded } from './Loaded';

const PERIODS: { value: Period; text: string }[] = [
  { value: 'year', text: 'Letzte 12 Monate' },
  { value: 'all', text: 'Alle' },
];
const PAGE_SIZE = 100;

/** Official names. Without the list the code itself is shown. */
function useNames(set: string): (code: string) => string {
  const codes = useLoaded(set, () => loadCodes(set));
  return (code) => codes.value?.find((entry) => entry.code === code)?.name ?? code;
}

/** Going back to an earlier period is immediate. */
function usePeriod<T>(period: Period, load: (period: Period) => Promise<T>): Loaded<T> {
  const seen = useRef(new Map<Period, T>());
  return useLoaded(period, async () => {
    const value = seen.current.get(period) ?? (await load(period));
    seen.current.set(period, value);
    return value;
  });
}

const AnimalLink = ({ earTag }: { earTag: string }) => (
  <a href={animalHash(earTag)}>
    <EarTag number={earTag} />
  </a>
);

/** Table whose first column names the animal. Large lists stay fast if only the first rows are drawn. */
function ReportTable<T>({ rows, headings, children }: { rows: T[]; headings: string[]; children: (row: T) => ReactNode[] }) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  return (
    <>
      <table className="table">
        <thead>
          <tr>
            {headings.map((heading, i) => (
              <th key={heading} scope="col" className={i > 1 ? 'wide-only' : undefined}>
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.slice(0, limit).map((row, i) => {
            const [first, ...others] = children(row);
            return (
              <tr key={i}>
                <th scope="row">{first}</th>
                {others.map((cell, j) => (
                  <td key={j} className={j > 0 ? 'wide-only' : undefined}>
                    {cell}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length > limit && (
        <button type="button" className="button-secondary" onClick={() => setLimit(limit + PAGE_SIZE)}>
          Weitere zeigen
        </button>
      )}
    </>
  );
}

export function TestResults() {
  const [period, setPeriod] = useState<Period>('year');
  const results = usePeriod(period, loadTestResults);
  const disease = useNames('TSN_SEUCHE');
  const outcome = useNames('GEN_ERG');
  const material = useNames('UNTS_MAT');
  const method = useNames('GEN_METH');
  return (
    <>
      <h2>Untersuchungsergebnisse</h2>
      <Choice name="results-period" label="Probenahme" value={period} options={PERIODS} onChoose={setPeriod} />
      <p className="muted">
        Auffällige Ergebnisse zeigt HI-Tier oft erst, wenn das Veterinäramt sie freigegeben hat. Fehlt ein Befund, frag dort nach.
      </p>
      <Pending loaded={results} list>Untersuchungsergebnisse werden geladen …</Pending>
      {results.value && (
        <p role="status">
          {results.value.length === 0
            ? `${period === 'year' ? 'In den letzten 12 Monaten zeigt' : 'Bisher zeigt'} HI-Tier kein Untersuchungsergebnis.`
            : `${results.value.length} ${results.value.length === 1 ? 'Ergebnis' : 'Ergebnisse'}, neueste zuerst`}
        </p>
      )}
      {results.value && results.value.length > 0 && (
        <ReportTable key={period} rows={results.value} headings={['Tier', 'Ergebnis', 'Probe', 'Methode']}>
          {(row) => [
            row.earTag ? <AnimalLink earTag={row.earTag} /> : row.group || 'Bestand',
            <>
              {outcome(row.result)}
              <span className="second-line">{disease(row.disease)}</span>
              <span className="second-line">Probe vom {row.sampled}</span>
              <span className="second-line narrow-only">{material(row.material)}</span>
            </>,
            material(row.material),
            method(row.method),
          ]}
        </ReportTable>
      )}
    </>
  );
}

export function Vaccinations() {
  const [period, setPeriod] = useState<Period>('year');
  const animals = usePeriod(period, loadVaccinations);
  const herd = usePeriod(period, loadHerdVaccinations);
  const purpose = useNames('IMPF_ZWECK');
  const vaccine = useNames('IMPF_STOFF');
  const species = useNames('TIERART');
  const herdPurpose = useNames('IMPF_ZWE_B');
  const herdVaccine = useNames('IMPF_STO_B');
  const none = period === 'year' ? 'In den letzten 12 Monaten ist keine gemeldet.' : 'Es ist keine gemeldet.';
  return (
    <>
      <h2>Impfungen einzelner Tiere</h2>
      <Choice name="vaccinations-period" label="Impfdatum" value={period} options={PERIODS} onChoose={setPeriod} />
      <Pending loaded={animals} list>Impfungen werden geladen …</Pending>
      {animals.value && (
        <p role="status">{animals.value.length === 0 ? none : `${animals.value.length} ${animals.value.length === 1 ? 'Impfung' : 'Impfungen'}, neueste zuerst`}</p>
      )}
      {animals.value && animals.value.length > 0 && (
        <ReportTable key={period} rows={animals.value} headings={['Tier', 'Impfung', 'Impfstoff', 'Charge']}>
          {(row) => [
            <AnimalLink earTag={row.earTag} />,
            <>
              {purpose(row.purpose)}
              <span className="second-line">am {row.date}</span>
              <span className="second-line narrow-only">{vaccine(row.vaccine)}</span>
            </>,
            vaccine(row.vaccine),
            row.batch,
          ]}
        </ReportTable>
      )}
      <h2>Impfungen des ganzen Bestands</h2>
      <Pending loaded={herd} list>Bestandsimpfungen werden geladen …</Pending>
      {herd.value?.length === 0 && <p>{none}</p>}
      {herd.value && herd.value.length > 0 && (
        <ReportTable key={`herd-${period}`} rows={herd.value} headings={['Tiere', 'Impfung', 'Impfstoff', 'Charge']}>
          {(row) => [
            `${row.animals} ${species(row.species)}`,
            <>
              {herdPurpose(row.purpose)}
              <span className="second-line">am {row.date}</span>
              <span className="second-line narrow-only">{herdVaccine(row.vaccine)}</span>
            </>,
            herdVaccine(row.vaccine),
            row.batch,
          ]}
        </ReportTable>
      )}
    </>
  );
}
