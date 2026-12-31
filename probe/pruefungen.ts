export type Ergebnis = { ok: boolean; text: string };

/** Echtbetrieb liegt unter /HitCom, die öffentliche Testdatenbank unter /HitTest. */
export function adressen(pfad: string) {
  const system = /^\/HitTest\//i.test(pfad) ? 'HitTest' : 'HitCom';
  return { system, v1: `/${system}/bestreg.asp`, rest: `/${system}3/api/hit` };
}

/** V.1 antwortet in windows-1252, nicht in UTF-8. */
async function dokument(antwort: Response): Promise<Document> {
  const html = new TextDecoder('windows-1252').decode(await antwort.arrayBuffer());
  return new DOMParser().parseFromString(html, 'text/html');
}

export function zaehleTiere(doc: Document): number {
  return [...doc.querySelectorAll('tr')].filter((zeile) =>
    /^\s*[A-Z]{2} \d{2} \d{3} \d{5}/.test(zeile.cells[0]?.textContent ?? ''),
  ).length;
}

/** Ruft das Bestandsregister ab. Ausgelöst wird nur der Knopf „Anzeigen“. */
export async function pruefeV1(holen: typeof fetch): Promise<Ergebnis> {
  const { v1 } = adressen(location.pathname);
  const start = performance.now();
  const maske = await dokument(await holen(v1));
  if (maske.querySelector('[name=txtLogonPasswort]')) {
    return { ok: false, text: 'Nicht angemeldet. Bitte erst bei HI-Tier anmelden.' };
  }
  const knopf = [...maske.querySelectorAll<HTMLInputElement>('input[type=submit]')].find(
    (feld) => feld.value.trim() === 'Anzeigen',
  );
  if (!knopf?.form) return { ok: false, text: 'Knopf „Anzeigen“ nicht gefunden.' };

  const felder = new URLSearchParams();
  new FormData(knopf.form).forEach((wert, name) => {
    if (typeof wert === 'string') felder.append(name, wert);
  });
  felder.append(knopf.name, knopf.value);
  const antwort = await holen(v1, { method: 'POST', body: felder });
  const liste = await dokument(antwort);
  const tiere = zaehleTiere(liste);
  const umlaute = (liste.body.textContent ?? '').includes('für');
  return {
    ok: antwort.ok && tiere > 0 && umlaute,
    text: `Status ${antwort.status}, ${tiere} Tierzeilen, Umlaute ${umlaute ? 'richtig' : 'falsch'}, ${Math.round(performance.now() - start)} ms`,
  };
}

/** Sucht den Sitzungsschlüssel, egal wie tief er in der Antwort steckt. */
export function findeSchluessel(wert: unknown): string | undefined {
  if (typeof wert !== 'object' || wert === null) return undefined;
  for (const [name, inhalt] of Object.entries(wert)) {
    if (/^cache_?secret$/i.test(name) && typeof inhalt === 'string' && inhalt) return inhalt;
    const tiefer = findeSchluessel(inhalt);
    if (tiefer) return tiefer;
  }
  return undefined;
}

/** Nur Schwere und Prüfnummer, denn Fehlertexte können Betriebsdaten enthalten. */
export function meldungscodes(wert: unknown): string[] {
  if (typeof wert !== 'object' || wert === null) return [];
  const { schwere, plausi } = wert as { schwere?: unknown; plausi?: unknown };
  const eigene =
    typeof schwere === 'number' && typeof plausi === 'number' ? [`${schwere}/${plausi}`] : [];
  return [...new Set([...eigene, ...Object.values(wert).flatMap(meldungscodes)])];
}

export type Zugang = { betrieb: string; mitbenutzer: string; pin: string };

/**
 * Anmelden mit PIN, zweite Abfrage nur mit Sitzungsschlüssel, abmelden.
 * Zugangsdaten stehen nur in Kopfzeilen, nie in der Adresse. Kein erneuter Versuch bei Fehlern,
 * damit eine falsche PIN den Zugang nicht sperrt.
 */
export async function pruefeRest(holen: typeof fetch, zugang: Zugang): Promise<Ergebnis> {
  const { rest } = adressen(location.pathname);
  const ziffern = zugang.betrieb.replace(/\D/g, '');
  const nummer = ziffern.length === 12 ? `276${ziffern}` : ziffern;
  if (nummer.length !== 15) return { ok: false, text: 'Betriebsnummer braucht 12 Ziffern.' };
  if (!zugang.pin) return { ok: false, text: 'PIN fehlt.' };

  const wer: Record<string, string> = { 'hit-bnr': nummer, 'hit-timeout': '300' };
  if (zugang.mitbenutzer) wer['hit-mbn'] = zugang.mitbenutzer;
  const suche = new URLSearchParams({ columns: 'ZUGA_DAT', subcodes: 'R1' });
  const abfrage = `${rest}/ZUGANG?${suche}`;

  const erste = await holen(abfrage, { headers: { ...wer, 'hit-pin': zugang.pin } });
  const inhalt: unknown = await erste.json();
  const schluessel = findeSchluessel(inhalt);
  const erstes = `Anmeldung: Status ${erste.status}, Meldungen ${meldungscodes(inhalt).join(', ') || 'keine'}`;
  if (!schluessel) return { ok: false, text: `${erstes}, kein Sitzungsschlüssel` };

  const mitSchluessel = { ...wer, 'hit-secret': schluessel };
  let zweitesOk = false;
  let zweites = 'Abfrage mit Schlüssel fehlgeschlagen';
  let ende = 'Abmelden fehlgeschlagen';
  let endeOk = false;
  try {
    const zweite = await holen(abfrage, { headers: mitSchluessel });
    const codes = meldungscodes(await zweite.json());
    zweitesOk = zweite.ok;
    zweites = `mit Schlüssel: Status ${zweite.status}, Meldungen ${codes.join(', ') || 'keine'}`;
  } finally {
    // Beendet nur die eben geöffnete Sitzung, löscht keine Daten.
    const abmeldung = await holen(`${rest}/session`, { method: 'DELETE', headers: mitSchluessel });
    endeOk = abmeldung.ok;
    ende = `Abmelden: Status ${abmeldung.status}`;
  }
  return { ok: erste.ok && zweitesOk && endeOk, text: `${erstes}; ${zweites}; ${ende}` };
}

/** Lädt eine eingebaute Schrift ohne Netzabruf, damit die CSP der Seite nicht greift. */
export async function ladeSchrift(name: string, dataUrl: string, gewicht: string): Promise<void> {
  const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (z) =>
    z.charCodeAt(0),
  );
  const schrift = new FontFace(name, bytes.buffer, { weight: gewicht });
  await schrift.load();
  document.fonts.add(schrift);
}
