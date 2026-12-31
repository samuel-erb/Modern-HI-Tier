import { useState } from 'react';
import { errorText } from '../data/errors';
import { cancelMovement, type Movement, type Outcome } from '../data/movements';
import { Dialog } from '../design/Dialog';
import { movementHash } from './movementInput';

/** Cancelling is also the only way to correct a report: HI-Tier lets farmers not change them. */
export function CancelMovement({ movement, onClose }: { movement: Movement; onClose: (cancelled: boolean) => void }) {
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();
  const [error, setError] = useState<string>();
  const name = movement.direction === 'arrival' ? 'Zugang' : 'Abgang';
  const done = outcome?.state === 'done';

  async function run(action: () => Promise<Outcome>) {
    setBusy(true);
    setError(undefined);
    try {
      setOutcome(await action());
    } catch (reason) {
      setError(errorText(reason));
    }
    setBusy(false);
  }

  return (
    <Dialog title={done ? `${name} storniert` : `${name} stornieren?`} onClose={() => !busy && onClose(done)}>
      <div className="settings">
        <p>
          {name} von <strong>{movement.earTag}</strong> am <strong>{movement.date}</strong>
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {done ? (
          <div className="row">
            <a className="button" href={movementHash(movement.direction, [movement.earTag])}>
              Neu melden
            </a>
            <button type="button" className="button-secondary" onClick={() => onClose(true)}>
              Fertig
            </button>
          </div>
        ) : (
          <>
            {outcome?.state === 'question' ? (
              <p>HI-Tier fragt nach: {outcome.texts.join(' ')}</p>
            ) : (
              <p>Die Meldung wird in der amtlichen Datenbank gelöscht. Zum Korrigieren meldest du danach neu.</p>
            )}
            <button
              type="button"
              className="button"
              disabled={busy}
              onClick={() => void run(outcome?.state === 'question' ? outcome.confirm : () => cancelMovement(movement))}
            >
              {busy ? 'Wird storniert …' : 'Ja, stornieren'}
            </button>
          </>
        )}
      </div>
    </Dialog>
  );
}
