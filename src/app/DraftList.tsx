import { draftTitle, useDrafts, writeDraft } from './drafts';

/** Reports that were begun but not sent */
export function DraftList() {
  const entries = Object.entries(useDrafts()).flatMap(([key, draft]) => {
    const title = draftTitle(key, draft);
    return title ? [{ key, title }] : [];
  });
  if (entries.length === 0) return null;
  return (
    <section className="settings">
      <h2>Noch nicht gesendet</h2>
      <ul className="breeds">
        {entries.map(({ key, title }) => (
          <li key={key}>
            <a href={key}>{title}</a>
            <button type="button" className="button-text" aria-label={`${title} verwerfen`} onClick={() => writeDraft(key)}>
              Verwerfen
            </button>
          </li>
        ))}
      </ul>
      <p className="muted">Bleibt in diesem Tab, bis du dich abmeldest oder ihn schließt.</p>
    </section>
  );
}
