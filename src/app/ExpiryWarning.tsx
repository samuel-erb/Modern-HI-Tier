import { useEffect, useState } from 'react';
import { errorText } from '../data/errors';
import { markActivity, remainingTime, signOut } from '../data/session';
import { openV1 } from '../data/v1';
import { Dialog } from '../design/Dialog';
import { basePath } from './address';

const WARN_BEFORE_MS = 2 * 60_000;
const CHECK_EVERY_MS = 5_000;

type State = 'fine' | 'soon' | 'expired';

function readState(): State {
  const left = remainingTime();
  if (left === undefined || left > WARN_BEFORE_MS) return 'fine';
  return left > 0 ? 'soon' : 'expired';
}

/** Warns before HI-Tier signs out, so no input gets lost. Activity in other tabs counts, too. */
export function ExpiryWarning() {
  const [state, setState] = useState<State>('fine');
  const [error, setError] = useState<string>();

  useEffect(() => {
    // Loading this page was a request itself.
    markActivity();
    const timer = setInterval(() => setState(readState()), CHECK_EVERY_MS);
    return () => clearInterval(timer);
  }, []);

  if (state === 'fine') return null;

  async function stay() {
    try {
      await openV1('menue.asp');
      setError(undefined);
      setState('fine');
    } catch (reason) {
      setError(errorText(reason));
    }
  }

  const expired = state === 'expired';
  return (
    <Dialog title={expired ? 'Sitzung abgelaufen' : 'Bist du noch da?'} onClose={() => void stay()}>
      <p>
        {expired
          ? 'HI-Tier hat dich vermutlich abgemeldet, weil länger nichts passiert ist. Angefangene Meldungen findest du nach dem Anmelden unter „Heute“.'
          : 'HI-Tier meldet dich in weniger als zwei Minuten ab. Angefangene Meldungen bleiben in diesem Tab erhalten.'}
      </p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="dialog-actions">
        {expired ? (
          <a className="button" href={`${basePath(location)}login.asp`}>
            Neu anmelden
          </a>
        ) : (
          <button type="button" className="button" onClick={() => void stay()}>
            Angemeldet bleiben
          </button>
        )}
        {!expired && (
          <button type="button" className="button-secondary" onClick={() => void signOut(document)}>
            Abmelden
          </button>
        )}
      </div>
    </Dialog>
  );
}
