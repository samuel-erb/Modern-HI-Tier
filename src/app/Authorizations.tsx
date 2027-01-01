import { type FormEvent, useState } from 'react';
import { type Authorization, grantAuthorization, loadAuthorizations, revokeAuthorization } from '../data/authorizations';
import { germanDate, sortableDate } from '../data/dates';
import { loadFarm } from '../data/farm';
import { parseFarm } from '../data/session';
import { Field, Select } from '../design/Field';
import { ConfirmDialog } from './ConfirmDialog';
import { DraftNote } from './DraftNote';
import { Pending, useLoaded } from './Loaded';
import { showFirstError } from './showFirstError';
import { useDraft } from './useDraft';

/** What farms usually need: vet, reporting, reading, everything. HI-Tier offers about 50 further ones. */
const COMMON = ['11', '3', '12', '2'];

/** "276090000000002" becomes "09 000 000 0002". */
const display = (number: string) => number.replace(/^276/, '').replace(/^(\d{2})(\d{3})(\d{3})(\d{4})$/, '$1 $2 $3 $4');
const toInput = (date: string) => date.split('.').reverse().join('-');
const fromInput = (date: string) => date.split('-').reverse().join('.');

const EMPTY = { number: '', type: '', from: '', until: '' };
type Draft = typeof EMPTY;

export function Authorizations() {
  const [version, setVersion] = useState(0);
  const managed = useLoaded(`managed-${version}`, loadAuthorizations);
  const farm = useLoaded(`farm-${version}`, loadFarm);
  const { draft, setDraft, restored, startOver } = useDraft<Draft>(EMPTY);
  const [errors, setErrors] = useState<Partial<Draft>>({});
  const [granting, setGranting] = useState<Omit<Authorization, 'name'>>();
  const [revoking, setRevoking] = useState<Authorization>();
  const change = (part: Partial<Draft>) => setDraft({ ...draft, ...part });
  const { list = [], types = [] } = managed.value ?? {};
  const typeName = (type: string) => types.find(({ value }) => value === type)?.text ?? type;
  // Authorities enter some themselves. The farm sees them, but cannot revoke them here.
  const key = (number: string) => parseFarm(number) ?? number;
  const count = (entries: { number: string }[], number: string) => entries.filter((entry) => key(entry.number) === key(number)).length;
  const authorized = farm.value?.authorized ?? [];
  const others = managed.value ? authorized.filter(({ number }) => count(authorized, number) > count(list, number)) : [];

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showFirstError(event.currentTarget);
    const number = parseFarm(draft.number);
    const today = germanDate(new Date());
    const found: Partial<Draft> = {
      ...(number ? {} : { number: 'Eine Betriebsnummer hat 12 Ziffern.' }),
      ...(draft.type ? {} : { type: 'Wähle die Art der Vollmacht.' }),
      ...(draft.until && sortableDate(draft.until) < sortableDate(draft.from || today) ? { until: 'Das Ende liegt vor dem Beginn.' } : {}),
    };
    setErrors(found);
    if (number && Object.keys(found).length === 0) setGranting({ ...draft, number });
  }

  const option = ({ value, text }: { value: string; text: string }) => (
    <option key={value} value={value}>
      {text}
    </option>
  );

  return (
    <>
      <h2>Erteilte Vollmachten</h2>
      <Pending loaded={managed} list>Vollmachten werden geladen …</Pending>
      {managed.value && list.length === 0 && <p>Du hast keine Vollmacht erteilt.</p>}
      {list.length > 0 && (
        <ul className="breeds">
          {list.map((entry) => (
            <li key={`${entry.number}-${entry.type}-${entry.from}`}>
              <span>
                <strong>{entry.name || display(entry.number)}</strong>
                <span className="second-line">{entry.name ? display(entry.number) : 'Name nicht freigegeben'}</span>
                {typeName(entry.type)}
                <span className="second-line">
                  ab {entry.from}, {entry.until ? `bis ${entry.until}` : 'bis auf Widerruf'}
                </span>
              </span>
              <button
                type="button"
                className="button-text quiet"
                aria-label={`${typeName(entry.type)} an ${display(entry.number)} widerrufen`}
                onClick={() => setRevoking(entry)}
              >
                Widerrufen
              </button>
            </li>
          ))}
        </ul>
      )}
      {farm.error && <p className="error" role="alert">Vollmachten, die andere Stellen eingetragen haben, ließen sich nicht laden. {farm.error}</p>}
      {others.length > 0 && (
        <>
          <h2>Zugriff über andere Stellen</h2>
          <p className="muted">Diese Vollmachten nennt HI-Tier in deinen Betriebsdaten. Hier lassen sie sich nicht widerrufen.</p>
          <ul className="breeds">
            {others.map(({ number, kind, name }, i) => (
              <li key={i}>
                <span>
                  <strong>{name || number}</strong>
                  {name && <span className="second-line">{number}</span>}
                  <span className="second-line">{kind}</span>
                </span>
              </li>
            ))}
          </ul>
        </>
      )}

      {managed.value && (
        <>
          <h2>Neue Vollmacht erteilen</h2>
          <form className="settings" onSubmit={check} noValidate>
            {restored && !granting && <DraftNote onStartOver={() => (startOver(), setErrors({}))} />}
            <Field
              name="authorized"
              label="Betriebsnummer des Bevollmächtigten"
              hint="12 Ziffern, zum Beispiel die deines Tierarztes"
              inputMode="numeric"
              autoComplete="off"
              error={errors.number}
              value={draft.number}
              onChange={(event) => change({ number: event.target.value })}
            />
            <Select label="Art der Vollmacht" value={draft.type} onChoose={(type) => change({ type })}>
              <option value="">Bitte wählen</option>
              <optgroup label="Häufig">{COMMON.flatMap((value) => types.filter((type) => type.value === value)).map(option)}</optgroup>
              <optgroup label="Weitere">{types.filter(({ value }) => !COMMON.includes(value)).map(option)}</optgroup>
            </Select>
            {errors.type && !draft.type && (
              <p className="error" role="alert">
                {errors.type}
              </p>
            )}
            <Field
              name="from"
              type="date"
              label="Gültig ab"
              hint="Leer bedeutet ab heute"
              value={toInput(draft.from)}
              onChange={(event) => change({ from: fromInput(event.target.value) })}
            />
            <Field
              name="until"
              type="date"
              label="Gültig bis"
              hint="Leer bedeutet bis auf Widerruf"
              error={errors.until}
              value={toInput(draft.until)}
              onChange={(event) => change({ until: fromInput(event.target.value) })}
            />
            <div className="row">
              <button type="submit" className="button">
                Vollmacht prüfen
              </button>
            </div>
          </form>
        </>
      )}
      {granting && (
        <ConfirmDialog
          question="Vollmacht erteilen?"
          done="Vollmacht erteilt"
          action="Ja, Vollmacht erteilen"
          subject={
            <>
              <strong>{typeName(granting.type)}</strong> an <strong>{display(granting.number)}</strong>, {granting.from ? `ab ${granting.from}` : 'ab heute'},{' '}
              {granting.until ? `bis ${granting.until}` : 'bis auf Widerruf'}
            </>
          }
          send={() => grantAuthorization(granting)}
          onDone={() => startOver()}
          onClose={(changed) => {
            setGranting(undefined);
            if (changed) setVersion(version + 1);
          }}
        >
          Prüfe die Nummer genau. HI-Tier zeigt nicht immer, wem sie gehört. Der Bevollmächtigte erhält damit Zugriff auf Daten deines Betriebs, je
          nach Art auch zum Melden. Du kannst die Vollmacht hier jederzeit widerrufen.
        </ConfirmDialog>
      )}
      {revoking && (
        <ConfirmDialog
          question="Vollmacht widerrufen?"
          done="Vollmacht widerrufen"
          action="Ja, widerrufen"
          keep="Nicht widerrufen"
          danger
          subject={
            <>
              <strong>{typeName(revoking.type)}</strong> an <strong>{revoking.name || display(revoking.number)}</strong>
            </>
          }
          send={() => revokeAuthorization(revoking)}
          onClose={(changed) => {
            setRevoking(undefined);
            if (changed) setVersion(version + 1);
          }}
        >
          Der Bevollmächtigte verliert diesen Zugriff. HI-Tier storniert die Vollmacht dafür.
        </ConfirmDialog>
      )}
    </>
  );
}
