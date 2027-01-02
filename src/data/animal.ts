import { queryV1 } from './v1';
import { readRows } from './v1Page';

export interface LifeEvent {
  kind: string;
  date: string;
  farm: string;
  /** "0 (OK)" if HI-Tier found no problem */
  severity: string;
  hint: string;
}

export interface HealthStatus {
  disease: string;
  code: string;
  /** Official code list that explains the code */
  codeSet?: string;
  since: string;
  tested: string;
  vaccinated: string;
}

export interface AnimalDetails {
  born: string;
  breed: string;
  sex: string;
  life: LifeEvent[];
  health: HealthStatus[];
}

const LIFE = ['Meldung', 'Datum', 'Betrieb', 'Schwere / Hinweis', 'Schwere / Hinweis 2'] as const;
const HEALTH = ['Gesundheitsstatus', 'Gesundheitsstatus 2', 'Status-Datum', 'letzte Unters.', 'letzte Impfung'] as const;

export function readAnimal(page: Document): AnimalDetails {
  const heading = [...page.querySelectorAll('h3')].map((h) => h.textContent ?? '').find((text) => text.includes('Lebenslauf')) ?? '';
  const fact = (name: string) => new RegExp(`${name}:\\s*([^,\\s]+)`).exec(heading)?.[1] ?? '';
  // Not every animal has a health table, for example if no status was ever reported.
  const hasHealth = [...page.querySelectorAll('td, th')].some((cell) => cell.textContent?.trim() === 'Gesundheitsstatus');
  return {
    born: fact('Geburtsdatum'),
    breed: fact('Rasse'),
    sex: fact('Geschlecht'),
    life: readRows(page, LIFE).map((row) => ({
      kind: row.Meldung.text,
      date: row.Datum.text,
      farm: row.Betrieb.text,
      severity: row['Schwere / Hinweis'].text,
      hint: row['Schwere / Hinweis 2'].text,
    })),
    health: !hasHealth
      ? []
      : readRows(page, HEALTH).map((row) => {
          const status = row['Gesundheitsstatus 2'];
          const codeSet = /cboAnzeigeCodeset=(\w+)/.exec(status.href ?? '')?.[1];
          return {
            disease: row.Gesundheitsstatus.text,
            code: status.text,
            ...(codeSet ? { codeSet } : {}),
            since: row['Status-Datum'].text,
            tested: row['letzte Unters.'].text,
            vaccinated: row['letzte Impfung'].text,
          };
        }),
  };
}

export const loadAnimal = async (earTag: string): Promise<AnimalDetails> =>
  readAnimal(await queryV1('einztier.asp', 'Anzeigen', { txtAnzeigeLom: earTag }));

export interface Calving {
  calf: string;
  born: string;
  farm: string;
  breed: string;
  sex: string;
}

const CALVINGS = ['Ohrmarke Kalb', 'Geburtsdatum', 'Betrieb', 'Rasse', 'Geschlecht'] as const;

/** V.1 writes "98 (XFM)" here, elsewhere only "XFM". */
const shortCode = (text: string) => /\(([^)]+)\)/.exec(text)?.[1] ?? text;

/** Birth reports for a mother, as far as this farm may see them */
export const readCalvings = (page: Document): Calving[] =>
  readRows(page, CALVINGS).map((row) => ({
    calf: row['Ohrmarke Kalb'].text,
    born: row.Geburtsdatum.text,
    farm: row.Betrieb.text,
    breed: shortCode(row.Rasse.text),
    sex: shortCode(row.Geschlecht.text),
  }));

export const loadCalvings = async (earTag: string): Promise<Calving[]> =>
  readCalvings(await queryV1('l_kalbun.asp', 'Daten anzeigen', { txtAnzeigeLom: earTag, radAnzeigeUmf: '0' }));
