import { germanDate } from './dates';
import { HitError } from './errors';
import { currentFarm } from './session';
import { queryV1 } from './v1';
import { readRows } from './v1Page';

export interface Animal {
  earTag: string;
  born: string;
  sex: string;
  breed: string;
  mother: string;
  arrived: string;
  left: string;
  /** Undefined if HI-Tier does not say, for example for males. Twins count as one calving. */
  calvings?: number;
  /** Undefined if there was none */
  lastCalving?: string;
}

const COLUMNS = ['Ohrmarke', 'Geb.datum', 'Geschl.', 'Rasse', 'Mutter', 'Zugang', 'Abgang'] as const;
const CALVING_COLUMNS = [...COLUMNS, 'Letztes Kalbedatum', 'Anzahl Kalbungen'] as const;

/** The herd matters more than the calving data, so it is also read if those columns are missing. */
function readRegister(page: Document) {
  try {
    return readRows(page, CALVING_COLUMNS);
  } catch (error) {
    if (!(error instanceof HitError) || error.kind !== 'unexpected') throw error;
    return readRows(page, COLUMNS).map((row) => ({ ...row, 'Letztes Kalbedatum': { text: '' }, 'Anzahl Kalbungen': { text: '' } }));
  }
}

export const readHerd = (page: Document): Animal[] =>
  readRegister(page).map((row) => ({
    earTag: row.Ohrmarke.text,
    born: row['Geb.datum'].text,
    sex: row['Geschl.'].text,
    breed: row.Rasse.text,
    mother: row.Mutter.text,
    arrived: row.Zugang.text,
    left: row.Abgang.text,
    ...(/^\d+$/.test(row['Anzahl Kalbungen'].text) ? { calvings: Number(row['Anzahl Kalbungen'].text) } : {}),
    ...(row['Letztes Kalbedatum'].text ? { lastCalving: row['Letztes Kalbedatum'].text } : {}),
  }));

/** Today's herd. Sets every choice itself, because HI-Tier remembers what the user picked last. */
export async function loadHerd(): Promise<Animal[]> {
  const today = germanDate(new Date());
  const page = await queryV1('bestreg.asp', 'Anzeigen', {
    txtAnzeigeBnr12: (await currentFarm()).replace(/^276/, ''),
    txtAnzeigeVon: today,
    txtAnzeigeBis: today,
    // Short form with calving data
    radBRForm: '5',
    radBRComp: '0',
  });
  return readHerd(page);
}
