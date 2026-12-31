import { useState } from 'react';
import { germanDate, sortableDate } from '../data/dates';
import { errorText } from '../data/errors';
import { deadline, loadZeroReports, setZeroReport, type ZeroReport } from '../data/zeroReports';
import { Dialog } from '../design/Dialog';
import { Choice } from '../design/Field';
import { Pending, useLoaded } from './Loaded';

const STATES = {
  reported: 'Nullmeldung liegt vor',
  open: 'Keine Nullmeldung',
};

/** Zero reports: confirms per half-year and type of use that no antibiotics were used. */
export function Medicines() {
  const [period, setPeriod] = useState<string>();
  const [version, setVersion] = useState(0);
  const [selected, setSelected] = useState<ZeroReport>();
  const loaded = useLoaded(`${period}-${version}`, () => loadZeroReports(period));
  const data = loaded.value;
  const [periods, setPeriods] = useState<{ value: string; text: string }[]>([]);
  // Keep the choice on screen while another half-year loads.
  if (data && periods.length === 0) setPeriods(data.periods);
  const shown = period ?? data?.period ?? '';
  const name = periods.find(({ value }) => value === shown)?.text ?? '';
  const due = deadline(name);
  const late = due !== undefined && sortableDate(germanDate(new Date())) > sortableDate(due);

  return (
    <section className="settings">
      <h2>Nullmeldung</h2>
      <p>
        Wurden in einem Halbjahr keine Antibiotika angewendet, meldest du das hier je Nutzungsart. Anwendungen selbst trägt seit 2023
        der Tierarzt ein.
      </p>
      {periods.length > 0 && <Choice name="period" label="Halbjahr" value={shown} options={periods} onChoose={setPeriod} />}
      <Pending loaded={loaded}>Nutzungsarten werden geladen …</Pending>
      {data && due && data.reports.some(({ state }) => state === 'open') && (
        <p className={late ? 'error' : 'muted'}>{late ? `Die Frist endete am ${due}.` : `Frist bis ${due}`}</p>
      )}
      {data?.reports.length === 0 && <p>Für dieses Halbjahr ist keine Nutzungsart gemeldet.</p>}
      {data && data.reports.length > 0 && (
        <ul className="breeds">
          {data.reports.map((report) => (
            <li key={report.field}>
              <span>
                <strong>{report.usageType}</strong>
                <br />
                {report.state === 'blocked' ? <span className="muted">{report.hint}</span> : STATES[report.state]}
              </span>
              {report.state !== 'blocked' && (
                <button
                  type="button"
                  className="button-text"
                  aria-label={`Nullmeldung für ${report.usageType} ${report.state === 'open' ? 'melden' : 'stornieren'}`}
                  onClick={() => setSelected(report)}
                >
                  {report.state === 'open' ? 'Melden' : 'Stornieren'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {selected && (
        <Confirm
          report={selected}
          period={shown}
          periodName={name}
          onClose={(changed) => {
            setSelected(undefined);
            if (changed) setVersion(version + 1);
          }}
        />
      )}
    </section>
  );
}

type ConfirmProps = { report: ZeroReport; period: string; periodName: string; onClose: (changed: boolean) => void };

function Confirm({ report, period, periodName, onClose }: ConfirmProps) {
  const reporting = report.state === 'open';
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask');
  const [error, setError] = useState<string>();

  async function send() {
    setState('busy');
    setError(undefined);
    try {
      await setZeroReport(period, report.usageType, reporting);
      setState('done');
    } catch (reason) {
      setError(errorText(reason));
      setState('ask');
    }
  }

  const done = reporting ? 'Nullmeldung gespeichert' : 'Nullmeldung storniert';
  return (
    <Dialog
      title={state === 'done' ? done : reporting ? 'Nullmeldung senden?' : 'Nullmeldung stornieren?'}
      // After an error it may still be stored, so the list is loaded again.
      onClose={() => state !== 'busy' && onClose(state === 'done' || error !== undefined)}
    >
      <div className="settings">
        <p>
          <strong>{report.usageType}</strong>, Halbjahr <strong>{periodName}</strong>
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {state === 'done' ? (
          <button type="button" className="button" onClick={() => onClose(true)}>
            Fertig
          </button>
        ) : (
          <>
            <p>
              {reporting
                ? 'Du bestätigst damit, dass bei diesen Tieren im ganzen Halbjahr keine Antibiotika angewendet wurden.'
                : 'Die Nullmeldung wird in der amtlichen Datenbank gelöscht.'}
            </p>
            <button type="button" className="button" disabled={state === 'busy'} onClick={() => void send()}>
              {state === 'busy' ? 'Wird gesendet …' : reporting ? 'Ja, Nullmeldung senden' : 'Ja, stornieren'}
            </button>
          </>
        )}
      </div>
    </Dialog>
  );
}
