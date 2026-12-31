/** Tells that earlier input is back and offers an empty form. */
export function DraftNote({ onStartOver }: { onStartOver: () => void }) {
  return (
    <div className="row notice">
      <span role="status">Deine Eingaben von vorhin sind noch da.</span>
      <button type="button" className="button-text" onClick={onStartOver}>
        Neu beginnen
      </button>
    </div>
  );
}
