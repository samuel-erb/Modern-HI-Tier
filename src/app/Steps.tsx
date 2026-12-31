const NAMES = { enter: 'Eingeben', check: 'Prüfen', send: 'Senden' };
export type Step = keyof typeof NAMES;

/** Shows how far a report has come. */
export function Steps({ step }: { step: Step }) {
  const keys = Object.keys(NAMES) as Step[];
  const current = keys.indexOf(step);
  return (
    <div className="steps">
      <p className="muted">
        Schritt {current + 1} von {keys.length}: {NAMES[step]}
      </p>
      <div aria-hidden="true">
        {keys.map((key, i) => (
          <span key={key} className={i <= current ? 'reached' : undefined} />
        ))}
      </div>
    </div>
  );
}
