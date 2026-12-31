import { assertAccepted, HitError } from './errors';
import { enqueue, openV1, pressV1 } from './v1';
import { readNotices, readRows } from './v1Page';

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

/** HI-Tier remembers earlier searches, so everything except the farm is emptied. */
function filter(page: Document, period: string): Record<string, string | null> {
  const values: Record<string, string | null> = {};
  for (const field of page.querySelector<HTMLSelectElement>('select[name=cboTAM_PERIODvon]')?.form?.elements ?? []) {
    if (field instanceof HTMLSelectElement) values[field.name] = field.options[0]?.value ?? '';
    else if (field instanceof HTMLInputElement && field.type === 'text' && field.name !== 'txtAnzeigeBnrHA_XIP') values[field.name] = '';
    else if (field instanceof HTMLInputElement && field.type === 'checkbox') values[field.name] = null;
  }
  return { ...values, cboTAM_PERIODvon: period, cboTAM_PERIODbis: period, radAnzeigeSort: '2', radAnzeigeUmf: '0' };
}

export const loadMedicineUse = (period: string): Promise<MedicineUse[]> =>
  enqueue(async () => {
    await openV1('menue.asp');
    const form = await openV1(PAGE);
    if (!form.querySelector('select[name=cboTAM_PERIODvon]')) throw new HitError('unexpected', [], 'no periods');
    const page = await pressV1(form, PAGE, 'Anzeigen', filter(form, period));
    assertAccepted(readNotices(page));
    return readMedicineUse(page);
  });
