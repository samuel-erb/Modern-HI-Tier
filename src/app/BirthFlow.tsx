import { type FormEvent, useEffect, useRef, useState } from 'react';
import { loadBirthForm, type Option, sendBirth } from '../data/births';
import { loadCodes } from '../data/codes';
import { germanDate } from '../data/dates';
import { loadEarTagStock } from '../data/earTags';
import { HitError } from '../data/errors';
import { loadPresentHerd } from '../data/herd';
import { EarTag } from '../design/EarTag';
import { Choice, Field, Select } from '../design/Field';
import { useSettings } from '../settings/store';
import { type BirthDraft, birthHash, findBirthErrors, findBirthWarnings } from './birthInput';
import { MotherSuggestions } from './MotherSuggestions';
import { BreedPicker, useBreeds } from './Breeds';
import { DateChoice } from './DateChoice';
import { animalHash } from './herdList';
import { DraftNote } from './DraftNote';
import { type Step, Steps } from './Steps';
import { showFirstError } from './showFirstError';
import { useDraft } from './useDraft';
import { Pending, useLoaded } from './Loaded';
import { resolveTag } from './movementInput';
import { ScanButton } from './Scanner';
import { SendResult, useSending } from './SendResult';

const SEXES: { value: 'W' | 'M'; text: string }[] = [
  { value: 'W', text: 'Weiblich' },
  { value: 'M', text: 'Männlich' },
];

const EXTRAS = [
  ['downer', 'Mutter lag fest'],
  ['umbilicalHernia', 'Nabelbruch'],
  ['retainedPlacenta', 'Nachgeburtsverhaltung'],
  ['embryoTransfer', 'Embryotransfer'],
] as const;

type Errors = Partial<Record<keyof BirthDraft, string>>;

const Options = ({ options }: { options: Option[] }) => (
  <>
    <option value="">Keine Angabe</option>
    {options.map(({ value, text }) => (
      <option key={value} value={value}>
        {text}
      </option>
    ))}
  </>
);

/** Enter, check, send, receipt, like the other reports. */
export function BirthFlow({ mother }: { mother: string }) {
  const ownBreeds = useSettings().breeds;
  const herd = useLoaded('herd', loadPresentHerd);
  const form = useLoaded('birth-form', loadBirthForm);
  const extended = form.value?.extended;
  // Each birth uses up a tag, so the stock is loaded again afterwards.
  const [sent, setSent] = useState(0);
  const stock = useLoaded(`ear-tags-${sent}`, loadEarTagStock);
  const nextTag = stock.value?.next;
  const { nameOf } = useBreeds();
  const [step, setStep] = useState<Step>('enter');
  const [errors, setErrors] = useState<Errors>({});
  const { draft, setDraft, restored, forget, keep, startOver } = useDraft<BirthDraft>({
    calf: '',
    mother,
    date: germanDate(new Date()),
    sex: '',
    breed: '',
    litter: '',
    downer: false,
    umbilicalHernia: false,
    retainedPlacenta: false,
    course: '',
    whereabouts: '',
    embryoTransfer: false,
  });
  const { sending, run } = useSending({ forget, keep });
  // The default breed may arrive later than the form.
  const values = { ...draft, breed: draft.breed || ownBreeds?.[0] || '' };
  const change = (part: Partial<BirthDraft>) => setDraft({ ...draft, ...part });

  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.closest('main')?.scrollTo(0, 0);
    title.current?.focus();
  }, [step]);

  // The chosen suggestion disappears, so the focus needs a new place.
  const motherField = () => title.current?.closest('section')?.querySelector<HTMLInputElement>('input[name=mother]');

  function check(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    showFirstError(event.currentTarget);
    const calf = resolveTag(values.calf, (stock.value?.open ?? []).map((earTag) => ({ earTag })), 'openTags');
    const cow = resolveTag(values.mother, herd.value ?? []);
    const resolved = { ...values, ...('tag' in calf ? { calf: calf.tag } : {}), ...('tag' in cow ? { mother: cow.tag } : {}) };
    const found: Errors = {
      ...findBirthErrors(resolved, germanDate(new Date())),
      ...('error' in calf ? { calf: calf.error } : {}),
      ...('error' in cow ? { mother: cow.error } : {}),
    };
    setErrors(found);
    setDraft(resolved);
    if (Object.keys(found).length === 0) setStep('check');
  }

  function send() {
    setStep('send');
    void run(async () => {
      const breedName = (await loadCodes('RASSE')).find(({ code }) => code === values.breed)?.name;
      if (!breedName || !values.sex) throw new HitError('unexpected', [], 'breed or sex missing');
      return sendBirth({ ...values, sex: values.sex, breedName });
    });
  }

  const summary = (
    <dl className="facts">
      <dt>Kalb</dt>
      <dd>
        <EarTag number={values.calf} />
      </dd>
      <dt>Mutter</dt>
      <dd>
        <EarTag number={values.mother} />
      </dd>
      <dt>Geboren</dt>
      <dd>{values.date}</dd>
      <dt>Geschlecht</dt>
      <dd>{SEXES.find(({ value }) => value === values.sex)?.text}</dd>
      <dt>Mehrling</dt>
      <dd>{values.litter}</dd>
      <dt>Rasse</dt>
      <dd>{nameOf(values.breed)}</dd>
      {values.course && (
        <>
          <dt>Verlauf</dt>
          <dd>{extended?.courses.find(({ value }) => value === values.course)?.text}</dd>
        </>
      )}
      {values.whereabouts && (
        <>
          <dt>Verbleib</dt>
          <dd>{extended?.whereabouts.find(({ value }) => value === values.whereabouts)?.text}</dd>
        </>
      )}
      {EXTRAS.some(([key]) => values[key]) && (
        <>
          <dt>Außerdem</dt>
          <dd>{EXTRAS.filter(([key]) => values[key]).map(([, text]) => text).join(', ')}</dd>
        </>
      )}
    </dl>
  );

  return (
    <section className="settings">
      <Steps step={step} />
      <h2 ref={title} tabIndex={-1}>
        {step === 'enter' ? 'Geburt melden' : step === 'check' ? 'Geburt prüfen' : 'Ergebnis'}
      </h2>
      {step === 'enter' && (
        <form className="settings" onSubmit={check} noValidate>
          {restored && <DraftNote onStartOver={() => (startOver(), setErrors({}))} />}
          <Pending loaded={herd}>Bestand wird geladen …</Pending>
          <Field
            name="calf"
            label="Ohrmarke des Kalbs"
            hint={stock.value ? 'Letzte Ziffern einer offenen oder ganze Ohrmarke' : 'Ganze Ohrmarke, zum Beispiel DE 09 000 00417'}
            error={errors.calf}
            autoComplete="off"
            value={values.calf}
            onChange={(event) => change({ calf: event.target.value })}
          />
          <ScanButton onFound={(calf) => change({ calf })}>Ohrmarke des Kalbs scannen</ScanButton>
          {nextTag && values.calf !== nextTag && (
            <button type="button" className="button-text" onClick={() => change({ calf: nextTag })}>
              Nächste freie: {nextTag}
            </button>
          )}
          {stock.error && <p className="muted">Deine offenen Ohrmarken konnten nicht geladen werden.</p>}
          <Field
            name="mother"
            label="Ohrmarke der Mutter"
            hint="Letzte Ziffern oder ganze Ohrmarke"
            error={errors.mother}
            autoComplete="off"
            value={values.mother}
            onChange={(event) => change({ mother: event.target.value })}
          />
          <MotherSuggestions
            herd={herd.value ?? []}
            typed={values.mother}
            date={values.date}
            onChoose={(tag) => {
              change({ mother: tag });
              setErrors(({ mother: _, ...others }) => others);
              motherField()?.focus();
            }}
          />
          <DateChoice label="Geboren" value={values.date} error={errors.date} onChange={(date) => change({ date })} />
          <Choice name="sex" label="Geschlecht" value={values.sex} options={SEXES} onChoose={(sex) => change({ sex })} />
          {errors.sex && !values.sex && (
            <p className="error" role="alert">
              {errors.sex}
            </p>
          )}
          <Pending loaded={form}>Geburtsformular wird geladen …</Pending>
          {form.value && (
            <Choice
              name="litter"
              label="Mehrling"
              value={values.litter}
              options={form.value.litters.map((text) => ({ value: text, text }))}
              onChoose={(litter) => change({ litter })}
            />
          )}
          {errors.litter && !values.litter && (
            <p className="error" role="alert">
              {errors.litter}
            </p>
          )}
          <BreedPicker value={values.breed} onChoose={(breed) => change({ breed })} />
          {errors.breed && !values.breed && (
            <p className="error" role="alert">
              {errors.breed}
            </p>
          )}
          {extended && (
            <>
              <Select label="Geburtsverlauf (freiwillig)" value={values.course} onChoose={(course) => change({ course })}>
                <Options options={extended.courses} />
              </Select>
              <Select label="Verbleib (freiwillig)" value={values.whereabouts} onChoose={(whereabouts) => change({ whereabouts })}>
                <Options options={extended.whereabouts} />
              </Select>
            </>
          )}
          <fieldset className="extras">
            <legend>Nur ankreuzen, wenn es zutrifft</legend>
            {EXTRAS.filter(([key]) => key !== 'embryoTransfer' || extended).map(([key, text]) => (
              <label key={key} className="checkbox">
                <input type="checkbox" checked={values[key]} onChange={(event) => change({ [key]: event.target.checked })} />
                {text}
              </label>
            ))}
          </fieldset>
          <div className="row">
            <button type="submit" className="button">
              Weiter zur Prüfung
            </button>
          </div>
        </form>
      )}
      {step === 'check' && (
        <>
          {summary}
          {findBirthWarnings(values, herd.value).map((warning) => (
            <p key={warning} className="error">
              {warning}
            </p>
          ))}
          <p className="muted">
            Nach dem Senden steht die Meldung in der amtlichen Datenbank. Ein Fehler lässt sich nur durch Stornieren beheben.
          </p>
          <div className="row">
            <button type="button" className="button" onClick={send}>
              Geburt an HI-Tier senden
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
          done="HI-Tier hat die Geburt bestätigt."
          onEdit={() => setStep('enter')}
          next={
            <button
              type="button"
              className="button-secondary"
              onClick={() => {
                // What belongs to the mother and the litter stays.
                startOver({ ...draft, calf: '', sex: '', umbilicalHernia: false, course: '', whereabouts: '' });
                setSent(sent + 1);
                setStep('enter');
              }}
            >
              Weiteres Kalb melden
            </button>
          }
          links={
            <>
              <a href={animalHash(values.mother)}>Zur Mutter</a>
              <a href="#/heute">Zu den letzten Meldungen</a>
            </>
          }
        >
          {summary}
        </SendResult>
      )}
    </section>
  );
}
