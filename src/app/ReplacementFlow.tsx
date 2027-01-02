import { type FormEvent, useEffect, useRef, useState } from 'react';
import { germanDate } from '../data/dates';
import { loadPresentHerd } from '../data/herd';
import { cancelReplacement, loadReplacementForm, orderReplacement } from '../data/replacements';
import { EarTag } from '../design/EarTag';
import { Choice, Select } from '../design/Field';
import { earTagKey, parseEarTag } from '../design/parseEarTag';
import { CancelReport } from './CancelReport';
import { animalHash } from './herdList';
import { DraftNote } from './DraftNote';
import { type Step, Steps } from './Steps';
import { showFirstError } from './showFirstError';
import { useDraft } from './useDraft';
import { suggestAnimals } from './completion';
import { EarTagField } from './EarTagField';
import { mapLoaded, Pending, useLoaded } from './Loaded';
import { displayTag, resolveTag } from './movementInput';
import { SendResult, useSending } from './SendResult';

const COUNTS: { value: 'one' | 'both'; text: string }[] = [
  { value: 'one', text: 'Eine Ohrmarke' },
  { value: 'both', text: 'Beide Ohrmarken' },
];

export const replacementHash = (earTag?: string) => `#/melden/ohrmarke${earTag ? `/${earTagKey(earTag)}` : ''}`;

export function readReplacementHash(hash: string): { earTag: string } | undefined {
  const match = /^#\/melden\/ohrmarke(?:\/([A-Z0-9]+))?$/i.exec(hash);
  return match ? { earTag: match[1] && parseEarTag(match[1]) ? displayTag(match[1]) : '' } : undefined;
}

type Draft = { earTag: string; count: '' | 'one' | 'both'; reason: string; kind: string };

export function ReplacementFlow({ earTag }: { earTag: string }) {
  const herd = useLoaded('herd', loadPresentHerd);
  const form = useLoaded('replacement-form', loadReplacementForm);
  const [step, setStep] = useState<Step>('enter');
  const { draft, setDraft, restored, forget, keep, startOver } = useDraft<Draft>({ earTag, count: '', reason: '', kind: '' });
  const [errors, setErrors] = useState<Partial<Draft>>({});
  const [cancelling, setCancelling] = useState(false);
  const { sending, run } = useSending({ forget, keep });
  const change = (part: Partial<Draft>) => setDraft({ ...draft, ...part });
  const { reasons = [], kinds = [] } = form.value ?? {};

  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.closest('main')?.scrollTo(0, 0);
    title.current?.focus();
  }, [step]);

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showFirstError(event.currentTarget);
    const animal = resolveTag(draft.earTag, herd.value ?? []);
    const found = {
      ...('error' in animal ? { earTag: animal.error } : {}),
      ...(draft.count ? {} : { count: 'Wähle, wie viele Ohrmarken fehlen.' }),
      ...(draft.reason ? {} : { reason: 'Wähle einen Grund.' }),
      ...(kinds.length > 0 && !draft.kind ? { kind: 'Wähle die Art der Ohrmarke.' } : {}),
    } as Partial<Draft>;
    setErrors(found);
    if ('tag' in animal) change({ earTag: animal.tag });
    if (Object.keys(found).length === 0) setStep('check');
  }

  const error = (key: 'count' | 'reason' | 'kind') =>
    errors[key] &&
    !draft[key] && (
      <p className="error" role="alert">
        {errors[key]}
      </p>
    );

  const summary = (
    <dl className="facts">
      <dt>Tier</dt>
      <dd>
        <EarTag number={draft.earTag} />
      </dd>
      <dt>Anzahl</dt>
      <dd>{COUNTS.find(({ value }) => value === draft.count)?.text}</dd>
      <dt>Grund</dt>
      <dd>{reasons.find(({ value }) => value === draft.reason)?.text}</dd>
      {draft.kind && (
        <>
          <dt>Art</dt>
          <dd>{kinds.find(({ value }) => value === draft.kind)?.text}</dd>
        </>
      )}
    </dl>
  );

  return (
    <section className="settings">
      <Steps step={step} />
      <h2 ref={title} tabIndex={-1}>
        {step === 'enter' ? 'Ohrmarke nachbestellen' : step === 'check' ? 'Bestellung prüfen' : 'Ergebnis'}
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
          <Choice name="count" label="Was brauchst du?" value={draft.count} options={COUNTS} onChoose={(count) => change({ count })} />
          {error('count')}
          <Pending loaded={form}>Bestellformular wird geladen …</Pending>
          {form.value && (
            <Select label="Grund" value={draft.reason} onChoose={(reason) => change({ reason })}>
              <option value="">Bitte wählen</option>
              {reasons.map(({ value, text }) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </Select>
          )}
          {error('reason')}
          {kinds.length > 0 && (
            <Select label="Art der Ohrmarke" value={draft.kind} onChoose={(kind) => change({ kind })}>
              <option value="">Bitte wählen</option>
              {kinds.map(({ value, text }) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </Select>
          )}
          {error('kind')}
          <div className="row">
            <button type="submit" className="button" disabled={!form.value}>
              Weiter zur Prüfung
            </button>
          </div>
        </form>
      )}
      {step === 'check' && (
        <>
          {summary}
          <p className="muted">Mit dem Senden bestellst du die Ohrmarke verbindlich bei HI-Tier.</p>
          <div className="row">
            <button
              type="button"
              className="button"
              onClick={() => {
                setStep('send');
                void run(() => orderReplacement({ ...draft, both: draft.count === 'both' }));
              }}
            >
              Bestellung an HI-Tier senden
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
          done="HI-Tier hat die Bestellung bestätigt."
          onEdit={() => setStep('enter')}
          next={
            <button type="button" className="button-secondary" onClick={() => setCancelling(true)}>
              Bestellung stornieren
            </button>
          }
          links={
            <>
              <a href={animalHash(draft.earTag)}>Zum Tier</a>
              {/* Some regional offices only accept orders by mail, which only the classic form can prepare. */}
              {sending.state === 'failed' && <a href="l_nachb.asp">Klassisches Formular öffnen</a>}
            </>
          }
        >
          {summary}
        </SendResult>
      )}
      {cancelling && (
        <CancelReport
          report={{
            name: 'Nachbestellung',
            earTag: draft.earTag,
            date: germanDate(new Date()),
            cancel: () => cancelReplacement(draft.earTag),
            again: replacementHash(),
          }}
          onClose={(cancelled) => {
            setCancelling(false);
            if (cancelled) location.hash = animalHash(draft.earTag);
          }}
        />
      )}
    </section>
  );
}
