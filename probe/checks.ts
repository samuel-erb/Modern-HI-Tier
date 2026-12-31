export type CheckResult = { ok: boolean; text: string };

/** The live system is at /HitCom, the public test database at /HitTest. */
export function endpoints(path: string) {
  const system = /^\/HitTest\//i.test(path) ? 'HitTest' : 'HitCom';
  return { system, v1: `/${system}/bestreg.asp`, rest: `/${system}3/api/hit` };
}

/** V.1 responds in windows-1252, not UTF-8. */
async function readDocument(response: Response): Promise<Document> {
  const html = new TextDecoder('windows-1252').decode(await response.arrayBuffer());
  return new DOMParser().parseFromString(html, 'text/html');
}

export function countAnimals(doc: Document): number {
  return [...doc.querySelectorAll('tr')].filter((row) =>
    /^\s*[A-Z]{2} \d{2} \d{3} \d{5}/.test(row.cells[0]?.textContent ?? ''),
  ).length;
}

/** Fetches the herd register. Only ever triggers the display button. */
export async function checkV1(request: typeof fetch): Promise<CheckResult> {
  const { v1 } = endpoints(location.pathname);
  const start = performance.now();
  const form = await readDocument(await request(v1));
  if (form.querySelector('[name=txtLogonPasswort]')) {
    return { ok: false, text: 'Nicht angemeldet. Bitte erst bei HI-Tier anmelden.' };
  }
  const button = [...form.querySelectorAll<HTMLInputElement>('input[type=submit]')].find(
    (field) => field.value.trim() === 'Anzeigen',
  );
  if (!button?.form) return { ok: false, text: 'Knopf „Anzeigen“ nicht gefunden.' };

  const fields = new URLSearchParams();
  new FormData(button.form).forEach((value, name) => {
    if (typeof value === 'string') fields.append(name, value);
  });
  fields.append(button.name, button.value);
  const response = await request(v1, { method: 'POST', body: fields });
  const list = await readDocument(response);
  const animals = countAnimals(list);
  const umlauts = (list.body.textContent ?? '').includes('für');
  return {
    ok: response.ok && animals > 0 && umlauts,
    text: `Status ${response.status}, ${animals} Tierzeilen, Umlaute ${umlauts ? 'richtig' : 'falsch'}, ${Math.round(performance.now() - start)} ms`,
  };
}

/** Finds the session secret, however deeply it is nested. */
export function findSecret(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  for (const [name, body] of Object.entries(value)) {
    if (/^cache_?secret$/i.test(name) && typeof body === 'string' && body) return body;
    const nested = findSecret(body);
    if (nested) return nested;
  }
  return undefined;
}

/** Only severity and check number, because message texts may contain farm data. */
export function messageCodes(value: unknown): string[] {
  if (typeof value !== 'object' || value === null) return [];
  const { schwere, plausi } = value as { schwere?: unknown; plausi?: unknown };
  const own =
    typeof schwere === 'number' && typeof plausi === 'number' ? [`${schwere}/${plausi}`] : [];
  return [...new Set([...own, ...Object.values(value).flatMap(messageCodes)])];
}

export type Credentials = { farm: string; subUser: string; pin: string };

/**
 * Signs in with the PIN, queries again with the session secret only, signs out.
 * Credentials go into headers, never into the URL. No retry on errors,
 * so a wrong PIN cannot lock the account.
 */
export async function checkRest(request: typeof fetch, credentials: Credentials): Promise<CheckResult> {
  const { rest } = endpoints(location.pathname);
  const digits = credentials.farm.replace(/\D/g, '');
  const number = digits.length === 12 ? `276${digits}` : digits;
  if (number.length !== 15) return { ok: false, text: 'Betriebsnummer braucht 12 Ziffern.' };
  if (!credentials.pin) return { ok: false, text: 'PIN fehlt.' };

  const identity: Record<string, string> = { 'hit-bnr': number, 'hit-timeout': '300' };
  if (credentials.subUser) identity['hit-mbn'] = credentials.subUser;
  const search = new URLSearchParams({ columns: 'ZUGA_DAT', subcodes: 'R1' });
  const queryUrl = `${rest}/ZUGANG?${search}`;

  const first = await request(queryUrl, { headers: { ...identity, 'hit-pin': credentials.pin } });
  const body: unknown = await first.json();
  const secret = findSecret(body);
  const firstText = `Anmeldung: Status ${first.status}, Meldungen ${messageCodes(body).join(', ') || 'keine'}`;
  if (!secret) return { ok: false, text: `${firstText}, kein Sitzungsschlüssel` };

  const withSecret = { ...identity, 'hit-secret': secret };
  let secondOk = false;
  let secondText = 'Abfrage mit Schlüssel fehlgeschlagen';
  let endText = 'Abmelden fehlgeschlagen';
  let endOk = false;
  try {
    const second = await request(queryUrl, { headers: withSecret });
    const codes = messageCodes(await second.json());
    secondOk = second.ok;
    secondText = `mit Schlüssel: Status ${second.status}, Meldungen ${codes.join(', ') || 'keine'}`;
  } finally {
    // Only ends the session opened above, deletes no data.
    const signOut = await request(`${rest}/session`, { method: 'DELETE', headers: withSecret });
    endOk = signOut.ok;
    endText = `Abmelden: Status ${signOut.status}`;
  }
  return { ok: first.ok && secondOk && endOk, text: `${firstText}; ${secondText}; ${endText}` };
}

/** Loads an embedded font without a request, so the CSP of the page does not apply. */
export async function loadFont(name: string, dataUrl: string, weight: string): Promise<void> {
  const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (z) =>
    z.charCodeAt(0),
  );
  const font = new FontFace(name, bytes.buffer, { weight });
  await font.load();
  document.fonts.add(font);
}
