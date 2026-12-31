import { type FormEvent, useEffect, useRef, useState } from 'react';
import { daysAgo, germanDate } from '../data/dates';
import { errorText, HitError } from '../data/errors';
import { type Animal, loadHerd } from '../data/herd';
import { type Direction, type Outcome, sendMovement } from '../data/movements';
import { parseFarm } from '../data/session';
import { EarTag } from '../design/EarTag';
import { Choice, Field } from '../design/Field';
import { present } from './herdList';
import { Pending, useLoaded } from './Loaded';
import { type Draft, findErrors, findWarning, resolveTag } from './movementInput';

const NAMES: Record<Direction, { one: string; many: string; partner: string }> = {
  arrival: { one: 'Zugang', many: 'Zugänge', partner: 'Vorbesitzer' },
  departure: { one: 'Abgang', many: 'Abgänge', partner: 'Nachbesitzer' },
};

const count = (direction: Direction, number: number) => (number === 1 ? `1 ${NAMES[direction].one}` : `${number} ${NAMES[direction].many}`);

type Result = { tag: string } & (
  | { state: 'sending' | 'done' | 'skipped' }
  | { state: 'failed' | 'uncertain'; text: string }
  | { state: 'question'; texts: string[]; confirm: () => Promise<Outcome> }
);

/** Enter, check, send, receipt. Nothing leaves the browser before the check. */
export function MovementFlow({ direction, tags }: { direction: Direction; tags: string[] }) {
  const [draft, setDraft] = useState<Draft>({ direction, tags, date: germanDate(new Date()), partner: '' });
  const [step, setStep] = useState<'enter' | 'check' | 'send'>('enter');
  const herd = useLoaded('herd', async () => present(await loadHerd()));
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.closest('main')?.scrollTo(0, 0);
    title.current?.focus();
  }, [step]);
  const name = NAMES[direction].one;

  return (
    <section className="settings">
      <h2 ref={title} tabIndex={-1}>
        {step === 'enter' ? `${name} melden` : step === 'check' ? `${name} prüfen` : 'Ergebnis'}
      </h2>
      {step === 'enter' && (
        <>
          <Pending loaded={herd}>Bestand wird geladen …</Pending>
          <Enter draft={draft} herd={herd.value ?? []} onChange={setDraft} onNext={() => setStep('check')} />
        </>
      )}
      {step === 'check' && <Check draft={draft} herd={herd.value} onBack={() => setStep('enter')} onSend={() => setStep('send')} />}
      {step === 'send' && (
        <Send
          draft={draft}
          onAgain={(remaining) => {
            setDraft({ ...draft, tags: remaining });
            setStep('enter');
          }}
        />
      )}
    </section>
  );
}

type EnterProps = { draft: Draft; herd: Animal[]; onChange: (draft: Draft) => void; onNext: () => void };

function Enter({ draft, herd, onChange, onNext }: EnterProps) {
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState<string>();
  const [checked, setChecked] = useState(false);
  const [today, yesterday] = [germanDate(new Date()), germanDate(daysAgo(1))];
  const [otherDay, setOtherDay] = useState(draft.date !== today && draft.date !== yesterday);
  const errors = findErrors(draft, today);
  const names = NAMES[draft.direction];

  /** Returns the tags including the one just typed, or undefined if that one is wrong. */
  function takeInput(): string[] | undefined {
    if (!input.trim()) return draft.tags;
    const result = resolveTag(input, draft.direction === 'departure' ? herd : []);
    if ('error' in result) {
      setInputError(result.error);
      return undefined;
    }
    const tags = draft.tags.includes(result.tag) ? draft.tags : [...draft.tags, result.tag];
    onChange({ ...draft, tags });
    setInput('');
    setInputError(undefined);
    return tags;
  }

  function next(event: FormEvent) {
    event.preventDefault();
    setChecked(true);
    const tags = takeInput();
    if (tags && Object.keys(findErrors({ ...draft, tags }, today)).length === 0) onNext();
  }

  const chooseDay = (day: string) => {
    setOtherDay(day === 'other');
    onChange({ ...draft, date: day === 'other' ? '' : day });
  };

  return (
    <form className="settings" onSubmit={next} noValidate>
      {draft.tags.length > 0 && (
        <ul className="breeds" aria-label="Ausgewählte Tiere">
          {draft.tags.map((tag) => (
            <li key={tag}>
              <EarTag number={tag} />
              <button
                type="button"
                className="button-text"
                aria-label={`${tag} entfernen`}
                onClick={() => onChange({ ...draft, tags: draft.tags.filter((other) => other !== tag) })}
              >
                Entfernen
              </button>
            </li>
          ))}
        </ul>
      )}
      <Field
        name="ear-tag"
        label={draft.tags.length > 0 ? 'Weiteres Tier' : 'Tier'}
        hint={draft.direction === 'departure' ? 'Letzte Ziffern oder ganze Ohrmarke' : 'Ganze Ohrmarke, zum Beispiel DE 09 000 00417'}
        error={inputError ?? (checked && !input.trim() ? errors.tags : undefined)}
        autoComplete="off"
        value={input}
        onChange={(event) => {
          setInput(event.target.value);
          setInputError(undefined);
        }}
        onKeyDown={(event) => {
          // Enter adds the animal first, so several can be typed quickly.
          if (event.key === 'Enter' && input.trim()) {
            event.preventDefault();
            takeInput();
          }
        }}
      />
      <div className="row">
        <button type="button" className="button-secondary" onClick={takeInput}>
          Tier hinzufügen
        </button>
      </div>
      <Choice
        name="day"
        label="Datum"
        value={otherDay ? 'other' : draft.date}
        onChoose={chooseDay}
        options={[
          { value: today, text: 'Heute' },
          { value: yesterday, text: 'Gestern' },
          { value: 'other', text: 'Anderer Tag' },
        ]}
      />
      {otherDay && (
        <Field
          name="date"
          type="date"
          label="Anderer Tag"
          error={checked ? errors.date : undefined}
          max={today.split('.').reverse().join('-')}
          value={draft.date.split('.').reverse().join('-')}
          onChange={(event) => onChange({ ...draft, date: event.target.value.split('-').reverse().join('.') })}
        />
      )}
      <Field
        name="partner"
        label={`${names.partner} (freiwillig)`}
        hint="Betriebsnummer mit 12 Ziffern"
        error={checked ? errors.partner : undefined}
        inputMode="numeric"
        autoComplete="off"
        value={draft.partner}
        onChange={(event) => onChange({ ...draft, partner: event.target.value })}
      />
      <div className="row">
        <button type="submit" className="button">
          Weiter zur Prüfung
        </button>
      </div>
    </form>
  );
}

type CheckProps = { draft: Draft; herd: Animal[] | undefined; onBack: () => void; onSend: () => void };

function Check({ draft, herd, onBack, onSend }: CheckProps) {
  return (
    <>
      <p>
        {NAMES[draft.direction].one} am <strong>{draft.date}</strong>
        {draft.partner.trim() && (
          <>
            , {NAMES[draft.direction].partner} <strong>{draft.partner}</strong>
          </>
        )}
      </p>
      {!herd && <p className="muted">Der Bestand ist nicht geladen, deshalb wurden die Tiere nicht damit verglichen.</p>}
      <ul className="breeds" aria-label="Zu meldende Tiere">
        {draft.tags.map((tag) => (
          <li key={tag}>
            <EarTag number={tag} />
            <span className="error">{findWarning(tag, draft, herd)}</span>
          </li>
        ))}
      </ul>
      <p className="muted">Nach dem Senden steht die Meldung in der amtlichen Datenbank. Ein Fehler lässt sich nur durch Stornieren beheben.</p>
      <div className="row">
        <button type="button" className="button" onClick={onSend}>
          {count(draft.direction, draft.tags.length)} an HI-Tier senden
        </button>
        <button type="button" className="button-secondary" onClick={onBack}>
          Zurück
        </button>
      </div>
    </>
  );
}

function Send({ draft, onAgain }: { draft: Draft; onAgain: (tags: string[]) => void }) {
  const [results, setResults] = useState<Result[]>([]);
  const started = useRef(false);

  const update = (result: Result) => setResults((all) => all.map((other) => (other.tag === result.tag ? result : other)));

  async function run(tag: string, action: () => Promise<Outcome>): Promise<boolean> {
    try {
      const outcome = await action();
      update(outcome.state === 'done' ? { tag, state: 'done' } : { tag, ...outcome });
      return true;
    } catch (error) {
      const kind = error instanceof HitError ? error.kind : 'uncertain';
      const uncertain = kind === 'uncertain';
      update({ tag, state: uncertain ? 'uncertain' : 'failed', text: errorText(error) });
      // Rejections concern one animal, everything else would hit the next ones, too.
      return kind === 'rejected';
    }
  }

  useEffect(() => {
    // Must never run twice, otherwise reports would be sent twice.
    if (started.current) return;
    started.current = true;
    setResults(draft.tags.map((tag) => ({ tag, state: 'sending' })));
    void (async () => {
      const partner = parseFarm(draft.partner)?.replace(/^276/, '') ?? '';
      let proceed = true;
      for (const tag of draft.tags) {
        if (proceed) proceed = await run(tag, () => sendMovement({ direction: draft.direction, earTag: tag, date: draft.date, partner }));
        else update({ tag, state: 'skipped' });
      }
    })();
  }, []);

  const sent = results.filter(({ state }) => state === 'done').length;
  const busy = results.some(({ state }) => state === 'sending');
  const open = results.filter(({ state }) => state === 'failed' || state === 'skipped').map(({ tag }) => tag);

  return (
    <>
      <p role="status">
        {busy
          ? `Wird gesendet … ${sent} von ${results.length} bestätigt. Lass diese Seite offen.`
          : sent === results.length
            ? `Geschafft. HI-Tier hat ${count(draft.direction, sent)} zum ${draft.date} bestätigt.`
            : `HI-Tier hat ${sent} von ${results.length} Meldungen bestätigt.`}
      </p>
      <ul className="breeds" aria-label="Ergebnis je Tier">
        {results.map((result) => (
          <li key={result.tag}>
            <EarTag number={result.tag} />
            {result.state === 'sending' && <span className="muted">wird gesendet</span>}
            {result.state === 'done' && <strong>Gemeldet</strong>}
            {result.state === 'skipped' && <span className="error">Nicht gesendet</span>}
            {(result.state === 'failed' || result.state === 'uncertain') && <span className="error">{result.text}</span>}
            {result.state === 'question' && (
              <Question
                result={result}
                onConfirm={() => {
                  update({ tag: result.tag, state: 'sending' });
                  void run(result.tag, result.confirm);
                }}
                onDecline={() => update({ tag: result.tag, state: 'skipped' })}
              />
            )}
          </li>
        ))}
      </ul>
      {!busy && (
        <div className="row">
          {open.length > 0 && (
            <button type="button" className="button" onClick={() => onAgain(open)}>
              Nicht gesendete bearbeiten
            </button>
          )}
          <a href="#/heute">Zu den letzten Meldungen</a>
          <a href="#/tiere">Zum Bestand</a>
        </div>
      )}
    </>
  );
}

type QuestionProps = { result: Extract<Result, { state: 'question' }>; onConfirm: () => void; onDecline: () => void };

function Question({ result, onConfirm, onDecline }: QuestionProps) {
  return (
    <div>
      <p>HI-Tier fragt nach: {result.texts.join(' ')}</p>
      <div className="row">
        <button type="button" className="button-secondary" onClick={onConfirm}>
          Trotzdem melden
        </button>
        <button type="button" className="button-text" onClick={onDecline}>
          Nicht melden
        </button>
      </div>
    </div>
  );
}
