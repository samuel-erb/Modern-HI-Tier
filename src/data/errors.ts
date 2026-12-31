export type Severity = 'success' | 'hint' | 'question' | 'error';

/** Severity applies to the whole block: V.1 does not say which text belongs to which severity. */
export interface Notice {
  severity: Severity;
  texts: string[];
}

/**
 * session-expired: sign in again. rejected: HI-Tier answered with errors or questions.
 * uncertain: a report was sent, but the answer is missing, so it may be stored.
 * unexpected: the page or response changed, so nothing may be guessed. network: no answer.
 */
export type HitErrorKind = 'session-expired' | 'rejected' | 'unexpected' | 'network' | 'uncertain';

export class HitError extends Error {
  constructor(
    readonly kind: HitErrorKind,
    readonly notices: Notice[] = [],
    /** Technical detail for debugging, must never contain farm data. */
    detail = '',
  ) {
    super(detail ? `${kind}: ${detail}` : kind);
    this.name = 'HitError';
  }
}

/** Throws if HI-Tier reported an error or asks for a confirmation. */
export function assertAccepted(notices: Notice[]): void {
  const problems = notices.filter(({ severity }) => severity === 'error' || severity === 'question');
  if (problems.length > 0) throw new HitError('rejected', problems);
}

/** Text shown to the user. */
export function errorText(error: unknown): string {
  if (!(error instanceof HitError)) return 'Es ist ein unerwarteter Fehler aufgetreten. Lade die Seite neu.';
  switch (error.kind) {
    case 'session-expired':
      return 'Deine Sitzung ist abgelaufen. Melde dich neu an.';
    case 'rejected':
      return error.notices.flatMap(({ texts }) => texts).join(' ') || 'HI-Tier hat die Anfrage abgelehnt.';
    case 'unexpected':
      return 'HI-Tier hat anders geantwortet als erwartet. Nutze dafür die klassische Ansicht.';
    case 'uncertain':
      return 'Es ist unklar, ob HI-Tier die Meldung gespeichert hat. Sieh unter „Zuletzt gemeldet“ nach, bevor du sie noch einmal sendest.';
    case 'network':
      return 'HI-Tier ist nicht erreichbar. Prüfe deine Verbindung und versuche es noch einmal.';
  }
}
