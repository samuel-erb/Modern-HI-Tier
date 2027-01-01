import { type ReactNode, useState } from 'react';
import { errorText } from '../data/errors';
import { Dialog } from '../design/Dialog';

interface Props {
  question: string;
  /** Title once it is done */
  done: string;
  action: string;
  /** Deletes something at HI-Tier */
  danger?: boolean;
  /** Names the way out of a dangerous action */
  keep?: string;
  /** What it is about, stays visible all the time */
  subject: ReactNode;
  /** What the action means */
  children: ReactNode;
  send: () => Promise<void>;
  /** Runs once HI-Tier has confirmed, before the dialog closes */
  onDone?: () => void;
  onClose: (changed: boolean) => void;
}

/** Asks before something is changed at HI-Tier and shows the result. */
export function ConfirmDialog({ question, done, action, danger, keep = 'Nicht stornieren', subject, children, send, onDone, onClose }: Props) {
  const [state, setState] = useState<'ask' | 'busy' | 'done'>('ask');
  const [error, setError] = useState<string>();

  async function start() {
    setState('busy');
    setError(undefined);
    try {
      await send();
      setState('done');
      onDone?.();
    } catch (reason) {
      setError(errorText(reason));
      setState('ask');
    }
  }

  return (
    <Dialog
      title={state === 'done' ? done : question}
      // After an error it may still be stored, so the page behind is loaded again.
      onClose={() => state !== 'busy' && onClose(state === 'done' || error !== undefined)}
    >
      <div className="settings">
        <p>{subject}</p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {state === 'done' ? (
          <button type="button" className="button" onClick={() => onClose(true)}>
            Fertig
          </button>
        ) : (
          <>
            <p>{children}</p>
            <div className="row">
              <button type="button" className={danger ? 'button danger' : 'button'} disabled={state === 'busy'} onClick={() => void start()}>
                {state === 'busy' ? 'Wird gesendet …' : action}
              </button>
              {danger && (
                <button type="button" className="button-secondary" disabled={state === 'busy'} onClick={() => onClose(error !== undefined)}>
                  {keep}
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </Dialog>
  );
}
