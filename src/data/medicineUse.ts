import { queryV1 } from './v1';
import { emptied, readRows } from './v1Page';

/** One use of antibiotics, as reported by the vet */
export interface MedicineUse {
  date: string;
  medicine: string;
  /** Code of the type of use, see code list TAMB_FORM */
  usageType: string;
  animals: string;
  /** With unit, for example "47,63 ml" */
  amount: string;
  /** Days of treatment */
  days: string;
}

/** Medicine pages have to be told which menu they were opened from. */
const PAGE = 'tam_meldungxabaw.asp?M=TAM&TAM_GRP=1';
const COLUMNS = [
  'DatumAnwendung /ggf. Abgabe',
  'Arzneimittel',
  'Nutzungs-art',
  'AnzahlbehandelteTiere',
  'Gesamt-anwend.-menge',
  // The first unit belongs to the amount per animal and day.
  'Maß-einheit 2',
  'Behandl.-tage',
] as const;

export const readMedicineUse = (page: Document): MedicineUse[] =>
  readRows(page, COLUMNS).map((row) => ({
    date: row['DatumAnwendung /ggf. Abgabe'].text,
    medicine: row.Arzneimittel.text,
    usageType: row['Nutzungs-art'].text,
    animals: row.AnzahlbehandelteTiere.text,
    amount: `${row['Gesamt-anwend.-menge'].text} ${row['Maß-einheit 2'].text.toLowerCase()}`.trim(),
    days: row['Behandl.-tage'].text,
  }));

export const loadMedicineUse = async (period: string): Promise<MedicineUse[]> =>
  readMedicineUse(
    await queryV1(PAGE, 'Anzeigen', (page) => ({
      ...emptied(page.querySelector<HTMLSelectElement>('select[name=cboTAM_PERIODvon]')?.form, ['txtAnzeigeBnrHA_XIP']),
      cboTAM_PERIODvon: period,
      cboTAM_PERIODbis: period,
      radAnzeigeSort: '2',
      radAnzeigeUmf: '0',
    })),
  );
