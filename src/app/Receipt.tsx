/** Clear end of a report: HI-Tier has confirmed it. */
export function Receipt({ children }: { children: string }) {
  return (
    <div className="receipt">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 12.5l5.5 5.5L20 7" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <p>
        <strong>Geschafft</strong>
        {children}
      </p>
    </div>
  );
}
