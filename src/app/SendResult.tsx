import { type ReactNode, useRef, useState } from 'react';
import { Receipt } from './Receipt';
import { errorText, HitError } from '../data/errors';
import type { Outcome } from '../data/reporting';

type Sending = { state: 'sending' | 'done' } | { state: 'failed'; text: string; uncertain: boolean } | Extract<Outcome, { state: 'question' }>;

/** Keeps the draft of a report as long as HI-Tier certainly has not stored it, for example after the session expired. */
export function useSending(draft: { forget: () => void; keep: () => void }) {
  const latest = useRef(draft);
  latest.current = draft;
  const [sending, setSending] = useState<Sending>({ state: 'sending' });
  async function run(action: () => Promise<Outcome>) {
    setSending({ state: 'sending' });
    latest.current.forget();
    try {
      const outcome = await action();
      if (outcome.state === 'question') latest.current.keep();
      setSending(outcome);
    } catch (error) {
      const uncertain = error instanceof HitError && error.kind === 'uncertain';
      if (!uncertain) latest.current.keep();
      setSending({ state: 'failed', text: errorText(error), uncertain });
    }
  }
  return { sending, run };
}

type SendResultProps = ReturnType<typeof useSending> & {
  done: string;
  onEdit: () => void;
  /** What was sent */
  children: ReactNode;
  /** Shown once HI-Tier has confirmed */
  next?: ReactNode;
  /** Shown as soon as there is an answer */
  links: ReactNode;
};

/** Last step of a single report: progress, receipt, question or error. */
export function SendResult({ sending, run, done, onEdit, children, next, links }: SendResultProps) {
  return (
    <>
      <div role="status">
        {sending.state === 'sending' && 'Wird gesendet … Lass diese Seite offen.'}
        {sending.state === 'done' && <Receipt>{done}</Receipt>}
        {sending.state === 'question' && `HI-Tier fragt nach: ${sending.texts.join(' ')}`}
      </div>
      {sending.state === 'failed' && (
        <p className="error" role="alert">
          {sending.text}
        </p>
      )}
      {children}
      <div className="row">
        {sending.state === 'question' && (
          <button type="button" className="button" onClick={() => void run(sending.confirm)}>
            Trotzdem melden
          </button>
        )}
        {(sending.state === 'question' || (sending.state === 'failed' && !sending.uncertain)) && (
          <button type="button" className="button-secondary" onClick={onEdit}>
            Angaben bearbeiten
          </button>
        )}
        {sending.state === 'done' && next}
        {sending.state !== 'sending' && links}
      </div>
    </>
  );
}
