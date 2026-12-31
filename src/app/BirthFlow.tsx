import { type FormEvent, useEffect, useRef, useState } from 'react';
import { loadBirthForm, type Option, sendBirth } from '../data/births';
import { loadCodes } from '../data/codes';
import { germanDate } from '../data/dates';
import { loadEarTagStock } from '../data/earTags';
import { errorText, HitError } from '../data/errors';
import { loadHerd } from '../data/herd';
import type { Outcome } from '../data/reporting';
import { EarTag } from '../design/EarTag';
import { Choice, Field, Select } from '../design/Field';
import { useSettings } from '../settings/store';
import { type BirthDraft, birthHash, findBirthErrors, findBirthWarnings } from './birthInput';
import { BreedPicker, useBreeds } from './Breeds';
import { DateChoice } from './DateChoice';
import { animalHash, present } from './herdList';
import { Pending, useLoaded } from './Loaded';
import { resolveTag } from './movementInput';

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
type Sending = { state: 'sending' | 'done' } | { state: 'failed'; text: string; uncertain: boolean } | Extract<Outcome, { state: 'question' }>;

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
  const herd = useLoaded('herd', async () => present(await loadHerd()));
  const form = useLoaded('birth-form', loadBirthForm);
  const extended = form.value?.extended;
  // Each birth uses up a tag, so the stock is loaded again afterwards.
  const [sent, setSent] = useState(0);
  const stock = useLoaded(`ear-tags-${sent}`, loadEarTagStock);
  const nextTag = stock.value?.next;
  const { nameOf } = useBreeds();
  const [step, setStep] = useState<'enter' | 'check' | 'send'>('enter');
  const [errors, setErrors] = useState<Errors>({});
  const [sending, setSending] = useState<Sending>({ state: 'sending' });
  const [draft, setDraft] = useState<BirthDraft>({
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
  // The default breed may arrive later than the form.
  const values = { ...draft, breed: draft.breed || ownBreeds?.[0] || '' };
  const change = (part: Partial<BirthDraft>) => setDraft({ ...draft, ...part });

  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.closest('main')?.scrollTo(0, 0);
    title.current?.focus();
  }, [step]);

  function check(event: FormEvent) {
    event.preventDefault();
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

  async function run(action: () => Promise<Outcome>) {
    setSending({ state: 'sending' });
    try {
      setSending(await action());
    } catch (error) {
      setSending({ state: 'failed', text: errorText(error), uncertain: error instanceof HitError && error.kind === 'uncertain' });
    }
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
      <h2 ref={title} tabIndex={-1}>
        {step === 'enter' ? 'Geburt melden' : step === 'check' ? 'Geburt prüfen' : 'Ergebnis'}
      </h2>
      {step === 'enter' && (
        <form className="settings" onSubmit={check} noValidate>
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
        <>
          <p role="status">
            {sending.state === 'sending' && 'Wird gesendet … Lass diese Seite offen.'}
            {sending.state === 'done' && 'Geschafft. HI-Tier hat die Geburt bestätigt.'}
            {sending.state === 'question' && `HI-Tier fragt nach: ${sending.texts.join(' ')}`}
          </p>
          {sending.state === 'failed' && (
            <p className="error" role="alert">
              {sending.text}
            </p>
          )}
          {summary}
          <div className="row">
            {sending.state === 'question' && (
              <button type="button" className="button" onClick={() => void run(sending.confirm)}>
                Trotzdem melden
              </button>
            )}
            {(sending.state === 'question' || (sending.state === 'failed' && !sending.uncertain)) && (
              <button type="button" className="button-secondary" onClick={() => setStep('enter')}>
                Angaben bearbeiten
              </button>
            )}
            {sending.state === 'done' && (
              <button
                type="button"
                className="button-secondary"
                onClick={() => {
                  // What belongs to the mother and the litter stays.
                  change({ calf: '', sex: '', umbilicalHernia: false, course: '', whereabouts: '' });
                  setSent(sent + 1);
                  setStep('enter');
                }}
              >
                Weiteres Kalb melden
              </button>
            )}
            {sending.state !== 'sending' && (
              <>
                <a href={animalHash(values.mother)}>Zur Mutter</a>
                <a href="#/heute">Zu den letzten Meldungen</a>
              </>
            )}
          </div>
        </>
      )}
    </section>
  );
}
