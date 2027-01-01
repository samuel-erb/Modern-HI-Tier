import { germanDate } from './dates';
import { assertAccepted, HitError } from './errors';
import { enqueue, openV1, pressV1, sendAndCheck } from './v1';
import { clean, readNotices, readRows } from './v1Page';

/** Opens a page, which HI-Tier fills in with what is stored. */
async function open(page: string): Promise<Document> {
  await openV1('menue.asp');
  const doc = await openV1(page);
  assertAccepted(readNotices(doc));
  return doc;
}

// What a form shows may be outdated after cancelling, so the current state always comes from the list.

/** Kinds of cattle farming with their fields and the columns of the list */
export const PRODUCTION = [
  { field: 'chkPROD_S_MIK', column: 'Milchkühe', text: 'Milchkühe' },
  { field: 'chkPROD_S_MUK', column: 'Mutter / Ammenkühe', text: 'Mutterkühe und Ammenkühe' },
  { field: 'chkPROD_S_SMK', column: 'Mastkühe', text: 'Mastkühe' },
  { field: 'chkPROD_V_MAR', column: 'Mastrinder', text: 'Mast von Bullen, Ochsen, Färsen, Kälbern' },
  { field: 'chkPROD_V_FRE', column: 'Fresser-aufzucht', text: 'Fresseraufzucht' },
  { field: 'chkPROD_V_JUR', column: 'Jungrinder-aufzucht', text: 'Jungrinderaufzucht' },
] as const;
export type ProductionField = (typeof PRODUCTION)[number]['field'];

export interface Production {
  since: string;
  kinds: ProductionField[];
  organic: boolean;
}

const PRODUCTION_PAGE = 'prod_richt.asp';
const PRODUCTION_COLUMNS = ['gültig von', 'gültig bis', 'ÖkologischeHaltung', ...PRODUCTION.map(({ column }) => column)] as const;

/** Undefined if nothing applies at the moment */
export function readProduction(page: Document): Production | undefined {
  const row = readRows(page, PRODUCTION_COLUMNS).find((entry) => entry['gültig bis'].text === 'offen');
  return (
    row && {
      since: row['gültig von'].text,
      kinds: PRODUCTION.filter(({ column }) => row[column].text === 'Ja').map(({ field }) => field),
      organic: row.ÖkologischeHaltung.text === 'Ja',
    }
  );
}

export const loadProduction = (): Promise<{ current: Production | undefined }> =>
  enqueue(async () => ({ current: readProduction(await open(PRODUCTION_PAGE)) }));

/** Applies from today. HI-Tier ends the earlier entry itself. */
export const saveProduction = ({ kinds, organic }: Omit<Production, 'since'>): Promise<void> =>
  enqueue(async () => {
    const page = await open(PRODUCTION_PAGE);
    await sendAndCheck(
      () =>
        pressV1(page, PRODUCTION_PAGE, 'Ändern / Speichern', {
          txtPROD_VON: germanDate(new Date()),
          txtPROD_BIS: '',
          radPROD_V_OEK: organic ? '1' : '0',
          ...Object.fromEntries(PRODUCTION.map(({ field }) => [field, kinds.includes(field) ? '1' : null])),
        }),
      async () => {
        const now = readProduction(await open(PRODUCTION_PAGE));
        return now?.organic === organic && PRODUCTION.every(({ field }) => now.kinds.includes(field) === kinds.includes(field));
      },
    );
  });

export interface Consent {
  /** "yes": only the register of HI-Tier is checked. Undefined if never answered. */
  answer?: 'yes' | 'no';
  since?: string;
  /** What the farm agrees to, in the words of HI-Tier */
  statement: string;
}

const CONSENT_PAGE = 'cc_bestrg.asp';

export function readConsent(page: Document): Consent {
  const statement = [...page.querySelectorAll('td')]
    .filter((cell) => !cell.querySelector('table'))
    .map((cell) => clean(cell.textContent))
    .find((text) => text.startsWith('Ich mache von der Möglichkeit Gebrauch'));
  if (!statement) throw new HitError('unexpected', [], 'no statement');
  const row = readRows(page, ['gültig von', 'gültig bis', 'Einverständnis'] as const).find((entry) => entry['gültig bis'].text === 'offen');
  if (!row) return { statement };
  const answer = { Ja: 'yes', Nein: 'no' }[row.Einverständnis.text] as 'yes' | 'no' | undefined;
  if (!answer) throw new HitError('unexpected', [], 'unknown consent');
  return { answer, since: row['gültig von'].text, statement };
}

export const loadConsent = (): Promise<Consent> => enqueue(async () => readConsent(await open(CONSENT_PAGE)));

export const saveConsent = (answer: 'yes' | 'no'): Promise<void> =>
  enqueue(async () => {
    const page = await open(CONSENT_PAGE);
    await sendAndCheck(
      () => pressV1(page, CONSENT_PAGE, 'Ändern / Speichern', { txtERK_RG_VON: germanDate(new Date()), radERK_RG: answer === 'yes' ? '1' : '2' }),
      async () => readConsent(await open(CONSENT_PAGE)).answer === answer,
    );
  });

/** Who may see name and address. Each field has the levels HI-Tier offers. */
export const SHARING = [
  { field: 'radDF_RI_HALT', text: 'Andere Halter eines Rindes, das bei dir war', levels: 2 },
  { field: 'radDF_RI_PUB', text: 'Alle Teilnehmer, die den Lebenslauf eines Rindes ansehen, das bei dir war', levels: 2 },
  { field: 'radDF_SW_VBNB', text: 'Übernehmer und Übergeber von Schweinen', levels: 2 },
  { field: 'radDF_SZ_VBNB', text: 'Übernehmer und Übergeber von Schafen und Ziegen', levels: 2 },
  { field: 'radDF_PUBLIK', text: 'Alle Teilnehmer, die nach deiner Betriebsnummer fragen', levels: 2 },
  { field: 'radDF_VOLLM', text: 'Betriebe, die dir eine Vollmacht gegeben haben', levels: 3 },
  // Not about the address but about figures on deaths
  { field: 'radDF_MORT', text: 'Behörde, um dich bei der Rindermortalität zu unterstützen, nicht für Kontrollen', levels: 1 },
] as const;
export type SharingField = (typeof SHARING)[number]['field'];
/** Level by field, empty if never answered */
export type Sharing = Record<SharingField, string>;

const SHARING_PAGE = 'dat_freig.asp';

export function readSharing(page: Document): Sharing {
  const found = readNotices(page)
    .flatMap(({ texts }) => texts)
    .some((text) => text.includes('in der Zentrale gefunden'));
  return Object.fromEntries(
    SHARING.map(({ field }) => {
      if (!page.querySelector(`input[name=${field}]`)) throw new HitError('unexpected', [], `field not found: ${field}`);
      return [field, found ? (page.querySelector<HTMLInputElement>(`input[name=${field}]:checked`)?.value ?? '') : ''];
    }),
  ) as Sharing;
}

const loadStoredSharing = async (): Promise<Sharing> => readSharing(await pressV1(await open(SHARING_PAGE), SHARING_PAGE, 'Anzeigen'));

export const loadSharing = (): Promise<Sharing> => enqueue(loadStoredSharing);

export const saveSharing = (wanted: Sharing): Promise<void> =>
  enqueue(async () => {
    const page = await open(SHARING_PAGE);
    await sendAndCheck(
      () => pressV1(page, SHARING_PAGE, 'Ändern/Speichern', Object.fromEntries(SHARING.map(({ field }) => [field, wanted[field] || null]))),
      async () => {
        const now = await loadStoredSharing();
        return SHARING.every(({ field }) => now[field] === wanted[field]);
      },
    );
  });
