import { useState } from 'react';
import { germanDate, sortableDate } from '../data/dates';
import { deadline, loadZeroReports, setZeroReport, type ZeroReport } from '../data/zeroReports';
import { Choice } from '../design/Field';
import { ConfirmDialog } from './ConfirmDialog';
import { Pending, useLoaded } from './Loaded';
import { MedicineHerds } from './MedicineHerds';
import { MedicineUses } from './MedicineUses';

const STATES = {
  reported: 'Nullmeldung liegt vor',
  open: 'Keine Nullmeldung',
};

/** Everything a farm has to do for the medicine statistics of a half-year. */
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
  const reporting = selected?.state === 'open';
  const late = due !== undefined && sortableDate(germanDate(new Date())) > sortableDate(due);

  return (
    <section className="settings">
      {periods.length > 0 && <Choice name="period" label="Halbjahr" value={shown} options={periods} onChoose={setPeriod} />}
      <h2>Nullmeldung</h2>
      <p>
        Wurden in einem Halbjahr keine Antibiotika angewendet, meldest du das hier je Nutzungsart. Anwendungen selbst trägt seit 2023
        der Tierarzt ein.
      </p>
      <Pending loaded={loaded} list>Nutzungsarten werden geladen …</Pending>
      {data && due && data.reports.some(({ state }) => state === 'open') && (
        <p className={late ? 'error' : 'muted'}>{late ? `Die Frist endete am ${due}.` : `Frist bis ${due}`}</p>
      )}
      {data?.reports.length === 0 && (
        <p>
          Bei HI-Tier ist für dieses Halbjahr keine Nutzungsart gespeichert. Ohne sie gibt es hier weder Nullmeldung noch Tierbestand. Ob dein
          Betrieb mitteilungspflichtig ist, sagt dir dein Veterinäramt.
        </p>
      )}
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
                  className={report.state === 'open' ? 'button-text' : 'button-text quiet'}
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
        <ConfirmDialog
          question={reporting ? 'Nullmeldung senden?' : 'Nullmeldung stornieren?'}
          done={reporting ? 'Nullmeldung gespeichert' : 'Nullmeldung storniert'}
          action={reporting ? 'Ja, Nullmeldung senden' : 'Ja, stornieren'}
          danger={!reporting}
          subject={
            <>
              <strong>{selected.usageType}</strong>, Halbjahr <strong>{name}</strong>
            </>
          }
          send={() => setZeroReport(shown, selected.usageType, reporting)}
          onClose={(changed) => {
            setSelected(undefined);
            if (changed) setVersion(version + 1);
          }}
        >
          {reporting
            ? 'Du bestätigst damit, dass bei diesen Tieren im ganzen Halbjahr keine Antibiotika angewendet wurden.'
            : 'Die Nullmeldung wird in der amtlichen Datenbank gelöscht.'}
        </ConfirmDialog>
      )}
      {data && <MedicineUses period={data.period} />}
      {data && data.reports.length > 0 && <MedicineHerds key={data.period} period={data.period} periodName={name} />}
    </section>
  );
}
