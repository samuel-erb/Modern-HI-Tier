import { type FormEvent, useEffect, useRef, useState } from 'react';
import { germanDate } from '../data/dates';
import { errorText, HitError } from '../data/errors';
import { type Animal, loadPresentHerd } from '../data/herd';
import { type Direction, sendMovement } from '../data/movements';
import type { Outcome } from '../data/reporting';
import { parseFarm } from '../data/session';
import { EarTag } from '../design/EarTag';
import { Field } from '../design/Field';
import { DateChoice } from './DateChoice';
import { Receipt } from './Receipt';
import { DraftNote } from './DraftNote';
import { type Step, Steps } from './Steps';
import { showFirstError } from './showFirstError';
import { useDraft } from './useDraft';
import { isEmptyTag, suggestAnimals } from './completion';
import { EarTagField } from './EarTagField';
import { type Loaded, mapLoaded, Pending, useLoaded } from './Loaded';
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
  const { draft, setDraft, restored, forget, keep, startOver } = useDraft<Draft>({ direction, tags, date: germanDate(new Date()), partner: '' });
  const [step, setStep] = useState<Step>('enter');
  const herd = useLoaded('herd', loadPresentHerd);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.closest('main')?.scrollTo(0, 0);
    title.current?.focus();
  }, [step]);
  const name = NAMES[direction].one;

  return (
    <section className="settings">
      <Steps step={step} />
      <h2 ref={title} tabIndex={-1}>
        {step === 'enter' ? `${name} melden` : step === 'check' ? `${name} prüfen` : 'Ergebnis'}
      </h2>
      {step === 'enter' && (
        <>
          {restored && <DraftNote onStartOver={startOver} />}
          <Pending loaded={herd}>Bestand wird geladen …</Pending>
          <Enter draft={draft} herd={herd} onChange={setDraft} onNext={() => setStep('check')} />
        </>
      )}
      {step === 'check' && <Check draft={draft} herd={herd.value} onBack={() => setStep('enter')} onSend={() => (forget(), setStep('send'))} />}
      {step === 'send' && (
        <Send
          draft={draft}
          onUnsent={(tags) => (tags.length > 0 ? keep({ ...draft, tags }) : forget())}
          onNext={() => {
            startOver({ ...draft, tags: [], partner: '' });
            setStep('enter');
          }}
          onAgain={(remaining) => {
            setDraft({ ...draft, tags: remaining });
            setStep('enter');
          }}
        />
      )}
    </section>
  );
}

type EnterProps = { draft: Draft; herd: Loaded<Animal[]>; onChange: (draft: Draft) => void; onNext: () => void };

function Enter({ draft, herd, onChange, onNext }: EnterProps) {
  const [input, setInput] = useState('');
  const [inputError, setInputError] = useState<string>();
  const [checked, setChecked] = useState(false);
  const today = germanDate(new Date());
  const errors = findErrors(draft, today);
  const names = NAMES[draft.direction];

  /** Returns the tags including the one just typed, or undefined if that one is wrong. */
  function takeInput(typed = input): string[] | undefined {
    if (isEmptyTag(typed)) return draft.tags;
    const result = resolveTag(typed, draft.direction === 'departure' ? (herd.value ?? []) : []);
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

  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showFirstError(event.currentTarget);
    setChecked(true);
    const tags = takeInput();
    if (tags && Object.keys(findErrors({ ...draft, tags }, today)).length === 0) onNext();
  }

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
      <EarTagField
        name="ear-tag"
        label={draft.tags.length > 0 ? 'Weiteres Tier' : 'Tier'}
        hint={draft.direction === 'departure' ? 'Letzte oder alle Ziffern' : 'Alle Ziffern, zum Beispiel 09 000 00417'}
        error={inputError ?? (checked && isEmptyTag(input) ? errors.tags : undefined)}
        value={input}
        onChange={(typed) => {
          setInput(typed);
          setInputError(undefined);
        }}
        onPick={takeInput}
        // An arriving animal is not in the herd yet, so the herd has nothing to offer for it.
        suggestions={draft.direction === 'departure' ? mapLoaded(herd, (animals) => suggestAnimals(animals.filter(({ earTag }) => !draft.tags.includes(earTag)))) : { value: [] }}
        onKeyDown={(event) => {
          // Enter adds the animal first, so several can be typed quickly.
          if (event.key === 'Enter' && !isEmptyTag(input)) {
            event.preventDefault();
            takeInput();
          }
        }}
      />
      <div className="row">
        <button type="button" className="button-secondary" onClick={() => takeInput()}>
          Tier hinzufügen
        </button>
      </div>
      <DateChoice label="Datum" value={draft.date} error={checked ? errors.date : undefined} onChange={(date) => onChange({ ...draft, date })} />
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

type SendProps = { draft: Draft; /** Animals that HI-Tier certainly has not stored a report for */ onUnsent: (tags: string[]) => void; onAgain: (tags: string[]) => void; onNext: () => void };

function Send({ draft, onUnsent, onAgain, onNext }: SendProps) {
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
  const unsent = results.filter(({ state }) => state === 'failed' || state === 'skipped' || state === 'question').map(({ tag }) => tag);
  useEffect(() => onUnsent(unsent), [unsent.join()]);

  return (
    <>
      <div role="status">
        {busy ? (
          `Wird gesendet … ${sent} von ${results.length} bestätigt. Lass diese Seite offen.`
        ) : results.length > 0 && sent === results.length ? (
          <Receipt>{`HI-Tier hat ${count(draft.direction, sent)} zum ${draft.date} bestätigt.`}</Receipt>
        ) : (
          `HI-Tier hat ${sent} von ${results.length} Meldungen bestätigt.`
        )}
      </div>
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
          {open.length === 0 && (
            <button type="button" className="button-secondary" onClick={onNext}>
              {`Weiteren ${NAMES[draft.direction].one} melden`}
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
