import { type ReactNode, useState } from 'react';
import {
  type Consent,
  loadConsent,
  loadProduction,
  loadSharing,
  PRODUCTION,
  type Production,
  saveConsent,
  saveProduction,
  saveSharing,
  SHARING,
  type Sharing,
} from '../data/declarations';
import { Choice, Select } from '../design/Field';
import { ConfirmDialog } from './ConfirmDialog';
import { Pending, useLoaded } from './Loaded';

export function Declarations() {
  return (
    <>
      <Section title="Produktionsrichtung" load={loadProduction}>
        {({ current }, reload) => <ProductionForm current={current} onSaved={reload} />}
      </Section>
      <Section title="Register bei Kontrollen" load={loadConsent}>
        {(consent, reload) => <ConsentForm consent={consent} onSaved={reload} />}
      </Section>
      <Section title="Wer deine Daten sehen darf" load={loadSharing}>
        {(sharing, reload) => <SharingForm stored={sharing} onSaved={reload} />}
      </Section>
    </>
  );
}

type SectionProps<T> = { title: string; load: () => Promise<T>; children: (value: T, reload: () => void) => ReactNode };

/** Each section loads on its own, so a problem with one does not block the others. */
function Section<T>({ title, load, children }: SectionProps<T>) {
  const [version, setVersion] = useState(0);
  const loaded = useLoaded(String(version), load);
  return (
    <>
      <h2>{title}</h2>
      <Pending loaded={loaded} list>{`${title}: Angaben werden geladen …`}</Pending>
      {loaded.value !== undefined && children(loaded.value, () => setVersion(version + 1))}
    </>
  );
}

const Unchanged = () => <p className="muted">Das entspricht dem gespeicherten Stand.</p>;

function ProductionForm({ current, onSaved }: { current: Production | undefined; onSaved: () => void }) {
  const [kinds, setKinds] = useState(current?.kinds ?? []);
  const [organic, setOrganic] = useState<'' | 'yes' | 'no'>(current ? (current.organic ? 'yes' : 'no') : '');
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string>();
  const unchanged = current && current.organic === (organic === 'yes') && PRODUCTION.every(({ field }) => current.kinds.includes(field) === kinds.includes(field));
  const names = PRODUCTION.filter(({ field }) => kinds.includes(field)).map(({ text }) => text);
  return (
    <>
      <p>{current ? `Gemeldet seit ${current.since}. Mehrere Angaben sind möglich.` : 'Noch nichts gemeldet. Mehrere Angaben sind möglich.'}</p>
      <div>
        {PRODUCTION.map(({ field, text }) => (
          <label key={field} className="checkbox">
            <input
              type="checkbox"
              checked={kinds.includes(field)}
              onChange={(event) => setKinds(event.target.checked ? [...kinds, field] : kinds.filter((kind) => kind !== field))}
            />
            {text}
          </label>
        ))}
      </div>
      <Choice
        name="organic"
        label="Werden alle Rinder ökologisch gehalten?"
        value={organic}
        options={[
          { value: 'yes', text: 'Ja' },
          { value: 'no', text: 'Nein' },
        ]}
        onChoose={setOrganic}
      />
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {unchanged ? (
        <Unchanged />
      ) : (
        <div className="row">
          <button
            type="button"
            className="button"
            onClick={() => {
              const missing = kinds.length === 0 ? 'Wähle mindestens eine Produktionsrichtung.' : organic ? undefined : 'Gib an, ob alle Rinder ökologisch gehalten werden.';
              setError(missing);
              setConfirming(!missing);
            }}
          >
            Produktionsrichtung prüfen
          </button>
        </div>
      )}
      <p>
        <a href="prod_richt.asp">Bestätigen, beenden oder stornieren (klassisch)</a>
      </p>
      {confirming && (
        <ConfirmDialog
          question="Produktionsrichtung speichern?"
          done="Produktionsrichtung gespeichert"
          action="Ja, speichern"
          subject={
            <>
              <strong>{names.join(', ')}</strong>, {organic === 'yes' ? 'ökologische Haltung' : 'keine ökologische Haltung'}
            </>
          }
          send={() => saveProduction({ kinds, organic: organic === 'yes' })}
          onClose={(changed) => (setConfirming(false), changed && onSaved())}
        >
          Die Angabe gilt ab heute. Eine frühere Angabe endet damit.
        </ConfirmDialog>
      )}
    </>
  );
}

const ANSWERS: { value: 'yes' | 'no'; text: string }[] = [
  { value: 'yes', text: 'Nur das Register bei HI-Tier' },
  { value: 'no', text: 'Auch mein Register im Betrieb' },
];

function ConsentForm({ consent, onSaved }: { consent: Consent; onSaved: () => void }) {
  const [answer, setAnswer] = useState<'' | 'yes' | 'no'>(consent.answer ?? '');
  const [confirming, setConfirming] = useState(false);
  return (
    <>
      <p>{consent.since ? `Erklärt seit ${consent.since}.` : 'Noch nichts erklärt.'}</p>
      <Choice name="consent" label="Was soll bei einer Vor-Ort-Kontrolle geprüft werden?" value={answer} options={ANSWERS} onChoose={setAnswer} />
      <details>
        <summary>Erklärung im Wortlaut</summary>
        <p>{consent.statement}</p>
      </details>
      {answer && answer === consent.answer && <Unchanged />}
      {answer && answer !== consent.answer && (
        <div className="row">
          <button type="button" className="button" onClick={() => setConfirming(true)}>
            Erklärung prüfen
          </button>
        </div>
      )}
      <p>
        <a href="cc_bestrg.asp">Erklärung stornieren (klassisch)</a>
      </p>
      {confirming && answer && (
        <ConfirmDialog
          question="Erklärung speichern?"
          done="Erklärung gespeichert"
          action="Ja, erklären"
          subject={<strong>{ANSWERS.find(({ value }) => value === answer)?.text}</strong>}
          send={() => saveConsent(answer)}
          onClose={(changed) => (setConfirming(false), changed && onSaved())}
        >
          {answer === 'yes' ? consent.statement : 'Die Erklärung gilt ab heute. Dein früheres Einverständnis endet damit.'}
        </ConfirmDialog>
      )}
    </>
  );
}

const LEVELS = ['Nichts', 'Nur den Namen', 'Name und Adresse', 'Name, Adresse und Kontaktdaten'];
const levelName = (levels: number, level: string) =>
  level === '' ? 'Noch nicht angegeben' : levels === 1 ? (level === '1' ? 'Erlaubt' : 'Nicht erlaubt') : (LEVELS[Number(level)] ?? level);

function SharingForm({ stored, onSaved }: { stored: Sharing; onSaved: () => void }) {
  const [draft, setDraft] = useState(stored);
  const [confirming, setConfirming] = useState(false);
  const changed = SHARING.filter(({ field }) => draft[field] !== stored[field]);
  return (
    <>
      <p>Die Freigabe ist freiwillig. Du kannst sie jederzeit ändern.</p>
      {SHARING.map(({ field, text, levels }) => (
        <Select key={field} label={text} value={draft[field]} onChoose={(level) => setDraft({ ...draft, [field]: level })}>
          {stored[field] === '' && <option value="">{levelName(levels, '')}</option>}
          {Array.from({ length: levels + 1 }, (_, level) => (
            <option key={level} value={level}>
              {levelName(levels, String(level))}
            </option>
          ))}
        </Select>
      ))}
      {changed.length === 0 ? (
        <Unchanged />
      ) : (
        <div className="row">
          <button type="button" className="button" onClick={() => setConfirming(true)}>
            {changed.length === 1 ? 'Änderung prüfen' : `${changed.length} Änderungen prüfen`}
          </button>
          <button type="button" className="button-text" onClick={() => setDraft(stored)}>
            Verwerfen
          </button>
        </div>
      )}
      {confirming && (
        <ConfirmDialog
          question="Freigabe ändern?"
          done="Freigabe geändert"
          action="Ja, ändern"
          subject={changed.map(({ field, text, levels }) => (
            <span key={field} className="second-line">
              {text}: <strong>{levelName(levels, draft[field])}</strong>
            </span>
          ))}
          send={() => saveSharing(draft)}
          onClose={(saved) => (setConfirming(false), saved && onSaved())}
        >
          Die Änderung gilt sofort.
        </ConfirmDialog>
      )}
    </>
  );
}
