import { type FormEvent, useEffect, useRef, useState } from 'react';
import { germanDate } from '../data/dates';
import { type ExitKind, loadExitChoices, sendExit } from '../data/exits';
import { loadPresentHerd } from '../data/herd';
import { EarTag } from '../design/EarTag';
import { Select } from '../design/Field';
import { earTagKey, parseEarTag } from '../design/parseEarTag';
import { DateChoice } from './DateChoice';
import { DraftNote } from './DraftNote';
import { type Step, Steps } from './Steps';
import { showFirstError } from './showFirstError';
import { useDraft } from './useDraft';
import { suggestAnimals } from './completion';
import { EarTagField } from './EarTagField';
import { mapLoaded, Pending, useLoaded } from './Loaded';
import { displayTag, findErrors, findWarning, resolveTag } from './movementInput';
import { SendResult, useSending } from './SendResult';

const TEXTS = {
  death: { path: 'tod', name: 'Tod oder Verlust', date: 'Wann?', choice: 'Was ist passiert?', missing: 'Wähle, was passiert ist.' },
  export: { path: 'export', name: 'Export', date: 'Versendet', choice: 'Zielland', missing: 'Wähle das Zielland.' },
} satisfies Record<ExitKind, object>;

export const exitHash = (kind: ExitKind, earTag?: string) => `#/melden/${TEXTS[kind].path}${earTag ? `/${earTagKey(earTag)}` : ''}`;

export function readExitHash(hash: string): { kind: ExitKind; earTag: string } | undefined {
  const match = /^#\/melden\/(tod|export)(?:\/([A-Z0-9]+))?$/i.exec(hash);
  if (!match) return undefined;
  const earTag = match[2] && parseEarTag(match[2]) ? displayTag(match[2]) : '';
  return { kind: match[1]!.toLowerCase() === 'tod' ? 'death' : 'export', earTag };
}

type Draft = { earTag: string; date: string; choice: string };

/** Reports that an animal died, got lost or was exported. */
export function ExitFlow({ kind, earTag }: { kind: ExitKind; earTag: string }) {
  const texts = TEXTS[kind];
  const herd = useLoaded('herd', loadPresentHerd);
  const choices = useLoaded(kind, () => loadExitChoices(kind));
  const [step, setStep] = useState<Step>('enter');
  const { draft, setDraft, restored, forget, keep, startOver } = useDraft<Draft>({ earTag, date: germanDate(new Date()), choice: '' });
  const [errors, setErrors] = useState<Partial<Draft>>({});
  const { sending, run } = useSending({ forget, keep });
  const change = (part: Partial<Draft>) => setDraft({ ...draft, ...part });

  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.closest('main')?.scrollTo(0, 0);
    title.current?.focus();
  }, [step]);

  const movement = { direction: 'departure' as const, tags: [draft.earTag], date: draft.date, partner: '' };
  const warning = findWarning(draft.earTag, movement, herd.value);

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showFirstError(event.currentTarget);
    const animal = resolveTag(draft.earTag, herd.value ?? []);
    const { date } = findErrors(movement, germanDate(new Date()));
    const found: Partial<Draft> = {
      ...('error' in animal ? { earTag: animal.error } : {}),
      ...(date ? { date } : {}),
      ...(draft.choice ? {} : { choice: texts.missing }),
    };
    setErrors(found);
    if ('tag' in animal) change({ earTag: animal.tag });
    if (Object.keys(found).length === 0) setStep('check');
  }

  const summary = (
    <dl className="facts">
      <dt>Tier</dt>
      <dd>
        <EarTag number={draft.earTag} />
      </dd>
      <dt>Datum</dt>
      <dd>{draft.date}</dd>
      <dt>{kind === 'death' ? 'Grund' : 'Zielland'}</dt>
      <dd>{choices.value?.find(({ value }) => value === draft.choice)?.text}</dd>
    </dl>
  );

  return (
    <section className="settings">
      <Steps step={step} />
      <h2 ref={title} tabIndex={-1}>
        {step === 'enter' ? `${texts.name} melden` : step === 'check' ? `${texts.name} prüfen` : 'Ergebnis'}
      </h2>
      {step === 'enter' && (
        <form className="settings" onSubmit={check} noValidate>
          {restored && <DraftNote onStartOver={() => (startOver(), setErrors({}))} />}
          <EarTagField
            name="ear-tag"
            label="Ohrmarke des Tiers"
            hint="Letzte Ziffern oder ganze Ohrmarke"
            error={errors.earTag}
            value={draft.earTag}
            onChange={(earTag) => change({ earTag })}
            suggestions={mapLoaded(herd, suggestAnimals)}
          />
          <DateChoice label={texts.date} value={draft.date} error={errors.date} onChange={(date) => change({ date })} />
          <Pending loaded={choices}>Auswahl wird geladen …</Pending>
          {choices.value && (
            <Select label={texts.choice} value={draft.choice} onChoose={(choice) => change({ choice })}>
              <option value="">Bitte wählen</option>
              {choices.value.map(({ value, text }) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </Select>
          )}
          {errors.choice && !draft.choice && (
            <p className="error" role="alert">
              {errors.choice}
            </p>
          )}
          <div className="row">
            <button type="submit" className="button" disabled={!choices.value}>
              Weiter zur Prüfung
            </button>
          </div>
        </form>
      )}
      {step === 'check' && (
        <>
          {summary}
          {warning && <p className="error">{warning}</p>}
          <p className="muted">
            Nach dem Senden steht die Meldung in der amtlichen Datenbank. Ein Fehler lässt sich nur durch Stornieren beheben.
          </p>
          <div className="row">
            <button
              type="button"
              className="button"
              onClick={() => {
                setStep('send');
                void run(() => sendExit({ kind, ...draft }));
              }}
            >
              Meldung an HI-Tier senden
            </button>
            <button type="button" className="button-secondary" onClick={() => setStep('enter')}>
              Zurück
            </button>
          </div>
        </>
      )}
      {step === 'send' && (
        <SendResult
          sending={sending}
          run={run}
          done="HI-Tier hat die Meldung bestätigt."
          onEdit={() => setStep('enter')}
          next={
            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                startOver({ earTag: '', date: draft.date, choice: kind === 'export' ? draft.choice : '' });
                setStep('enter');
              }}
            >
              Weiteres Tier melden
            </button>
          }
          links={
            <>
              <a href="#/heute">Zu den letzten Meldungen</a>
              <a href="#/tiere">Zum Bestand</a>
            </>
          }
        >
          {summary}
        </SendResult>
      )}
    </section>
  );
}
