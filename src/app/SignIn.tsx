import { type FormEvent, useEffect, useState } from 'react';
import { errorText, HitError } from '../data/errors';
import { endRestSession, parseFarm, signIn, type Timeout, TIMEOUTS } from '../data/session';
import { EarTag } from '../design/EarTag';
import { Choice, Field } from '../design/Field';
import { basePath, isTestSystem } from './address';
import { FullScreen } from './FullScreen';

type Minutes = `${Timeout}`;
const TIMEOUT_OPTIONS = TIMEOUTS.map((minutes) => ({ value: `${minutes}` as Minutes, text: `${minutes} Minuten` }));

const text = (data: FormData, name: string) => String(data.get(name) ?? '').trim();

function failureText(error: unknown): string {
  // The answer got lost, so HI-Tier may have signed in or counted a failed attempt.
  if (error instanceof HitError && (error.kind === 'network' || error.kind === 'unexpected')) {
    return 'Die Anmeldung ist unklar geblieben. Melde dich bitte über die klassische Ansicht an.';
  }
  return errorText(error);
}

export function SignIn({ onClassic }: { onClassic: () => void }) {
  const [withSubUser, setWithSubUser] = useState(false);
  const [minutes, setMinutes] = useState<Minutes>('20');
  const [busy, setBusy] = useState(false);
  const [farmError, setFarmError] = useState<string>();
  const [error, setError] = useState<string>();

  // HI-Tier asks for the PIN, so whatever session this tab still remembers is over.
  useEffect(() => void endRestSession(), []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const farm = parseFarm(text(data, 'farm'));
    setError(undefined);
    setFarmError(farm ? undefined : 'Die Betriebsnummer hat 12 Ziffern, mit 276 davor 15.');
    if (!farm) return;

    const pinField = form.elements.namedItem('pin') as HTMLInputElement;
    setBusy(true);
    try {
      await signIn(document, { farm, subUser: text(data, 'subUser'), pin: pinField.value, minutes: Number(minutes) as Timeout });
      location.assign(`${basePath(location)}menue.asp`);
    } catch (reason) {
      setError(failureText(reason));
      setBusy(false);
      pinField.focus();
    } finally {
      pinField.value = '';
    }
  }

  return (
    <FullScreen label="Anmelden">
      <main className="sign-in">
        <form onSubmit={(event) => void submit(event)}>
          {isTestSystem(location) && <span className="test-system">Testdatenbank</span>}
          <h1>Bei HI-Tier anmelden</h1>
          <Field name="farm" label="Betriebsnummer" autoComplete="username" inputMode="numeric" required error={farmError} />
          {withSubUser && <Field name="subUser" label="Mitbenutzer" autoComplete="off" required />}
          <Field name="pin" label="PIN" type="password" autoComplete="current-password" required />
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" className="button" aria-disabled={busy}>
            {busy ? 'Wird angemeldet …' : 'Anmelden'}
          </button>
          <div className="sign-in-links">
            <button type="button" className="button-text" onClick={() => setWithSubUser(!withSubUser)}>
              {withSubUser ? 'Ohne Mitbenutzer' : 'Als Mitbenutzer'}
            </button>
            <a href={`${basePath(location)}pinlost.asp`}>PIN vergessen</a>
          </div>
          <details>
            <summary>Automatisch abmelden nach {minutes} Minuten</summary>
            <Choice name="minutes" label="Abmelden nach" value={minutes} options={TIMEOUT_OPTIONS} onChoose={setMinutes} />
          </details>
          <p className="muted">
            Deine PIN geht direkt an HI-Tier und wird hier nicht gespeichert. Diese Oberfläche ist inoffiziell.
          </p>
          <button type="button" className="button-text" onClick={onClassic}>
            Klassische Ansicht öffnen
          </button>
        </form>
      </main>
      <div className="sign-in-picture wide-only" aria-hidden="true">
        <EarTag number="DE 09 000 00417" large />
      </div>
    </FullScreen>
  );
}
