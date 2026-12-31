import { useState } from 'react';
import { errorText } from '../data/errors';
import type { Outcome } from '../data/reporting';
import { Dialog } from '../design/Dialog';

export interface Cancellable {
  name: string;
  earTag: string;
  date: string;
  cancel: () => Promise<Outcome>;
  /** Address of the form for reporting it again */
  again: string;
}

/** Cancelling is also the only way to correct a report: HI-Tier lets farmers not change them. */
export function CancelReport({ report, onClose }: { report: Cancellable; onClose: (cancelled: boolean) => void }) {
  const { name, earTag, date, cancel, again } = report;
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<Outcome>();
  const [error, setError] = useState<string>();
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
          {name} von <strong>{earTag}</strong> am <strong>{date}</strong>
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {done ? (
          <div className="row">
            <a className="button" href={again}>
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
            <div className="row">
              <button
                type="button"
                className="button danger"
                disabled={busy}
                onClick={() => void run(outcome?.state === 'question' ? outcome.confirm : cancel)}
              >
                {busy ? 'Wird storniert …' : 'Ja, stornieren'}
              </button>
              <button type="button" className="button-secondary" disabled={busy} onClick={() => onClose(false)}>
                Nicht stornieren
              </button>
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
