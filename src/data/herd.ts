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
}

const COLUMNS = ['Ohrmarke', 'Geb.datum', 'Geschl.', 'Rasse', 'Mutter', 'Zugang', 'Abgang'] as const;

export const readHerd = (page: Document): Animal[] =>
  readRows(page, COLUMNS).map((row) => ({
    earTag: row.Ohrmarke.text,
    born: row['Geb.datum'].text,
    sex: row['Geschl.'].text,
    breed: row.Rasse.text,
    mother: row.Mutter.text,
    arrived: row.Zugang.text,
    left: row.Abgang.text,
  }));

const formatDate = (date: Date) => date.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Today's herd. Sets every choice itself, because HI-Tier remembers what the user picked last. */
export async function loadHerd(): Promise<Animal[]> {
  const today = formatDate(new Date());
  const page = await queryV1('bestreg.asp', 'Anzeigen', {
    txtAnzeigeBnr12: (await currentFarm()).replace(/^276/, ''),
    txtAnzeigeVon: today,
    txtAnzeigeBis: today,
    radBRForm: '0',
    radBRComp: '0',
  });
  return readHerd(page);
}
