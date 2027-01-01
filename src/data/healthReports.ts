import { daysAgo, germanDate } from './dates';
import { queryV1 } from './v1';
import { type Cell, emptied, readRows } from './v1Page';

export type Period = 'year' | 'all';

export interface TestResult {
  /** Empty for samples of the whole herd */
  earTag: string;
  group: string;
  sampled: string;
  tested: string;
  /** Codes, see the code lists TSN_SEUCHE, GEN_ERG, UNTS_MAT and GEN_METH */
  disease: string;
  result: string;
  material: string;
  method: string;
}

export interface Vaccination {
  earTag: string;
  date: string;
  /** Codes, see the code lists IMPF_ZWECK and IMPF_STOFF */
  purpose: string;
  vaccine: string;
  batch: string;
}

export interface HerdVaccination {
  /** Codes, see the code lists TIERART, IMPF_ZWE_B and IMPF_STO_B */
  species: string;
  purpose: string;
  vaccine: string;
  date: string;
  batch: string;
  animals: string;
}

/** "2 (POS)" becomes "POS", the key of the official code lists. */
const codeOf = ({ text }: Cell) => /\((\w+)\)$/.exec(text)?.[1] ?? text;

export const readTestResults = (page: Document): TestResult[] =>
  readRows(page, [
    'Ohrmarke (-»Einzeltier)',
    'Tier- oder Gruppen-ID',
    'Pr.nahmedat.',
    'Untersuchung (-»GEN_TEST)',
    'Tierseuche',
    'Ergebnis',
    'Material',
    'Methode',
  ] as const).map((row) => ({
    earTag: row['Ohrmarke (-»Einzeltier)'].text,
    group: row['Tier- oder Gruppen-ID'].text,
    sampled: row['Pr.nahmedat.'].text,
    tested: row['Untersuchung (-»GEN_TEST)'].text,
    disease: codeOf(row.Tierseuche),
    result: codeOf(row.Ergebnis),
    material: codeOf(row.Material),
    method: codeOf(row.Methode),
  }));

export const readVaccinations = (page: Document): Vaccination[] =>
  readRows(page, ['Ohrmarke', 'Impfdatum', 'Impfzweck', 'Impfstoff', 'Chargennummer'] as const).map((row) => ({
    earTag: row.Ohrmarke.text,
    date: row.Impfdatum.text,
    purpose: codeOf(row.Impfzweck),
    vaccine: codeOf(row.Impfstoff),
    batch: row.Chargennummer.text,
  }));

export const readHerdVaccinations = (page: Document): HerdVaccination[] =>
  readRows(page, ['Tierart', 'Impfdatum', 'Impfzweck', 'Impfstoff', 'Chargennummer', 'Anzahl Impftiere'] as const).map((row) => ({
    species: codeOf(row.Tierart),
    date: row.Impfdatum.text,
    purpose: codeOf(row.Impfzweck),
    vaccine: codeOf(row.Impfstoff),
    batch: row.Chargennummer.text,
    animals: row['Anzahl Impftiere'].text,
  }));

/** Newest first. The choices are fixed, so no earlier search narrows the list unseen. */
const load = (page: string, period: Period, choices: Record<string, string>) =>
  queryV1(`${page}?M=GES`, 'Anzeigen', (form) => ({
    ...emptied(form.querySelector<HTMLInputElement>('input[name=txtAnzeigeDatVB]')?.form, ['txtAnzeigeBnr_XIP']),
    txtAnzeigeDatVB: period === 'year' ? `${germanDate(daysAgo(365))}-${germanDate(new Date())}` : '',
    radAnzeigeUmf: '0',
    ...choices,
  }));

export const loadTestResults = async (period: Period): Promise<TestResult[]> =>
  // The period refers to the day the sample was taken.
  readTestResults(await load('meldunggen.asp', period, { radAnzeigeGrenz: '0', radAnzeigeSort: '4' }));

export const loadVaccinations = async (period: Period): Promise<Vaccination[]> =>
  readVaccinations(await load('meldungimpf.asp', period, { radAnzeigeGrenz: '0', radAnzeigeSort: '3' }));

export const loadHerdVaccinations = async (period: Period): Promise<HerdVaccination[]> =>
  readHerdVaccinations(await load('meldungimpf_b.asp', period, { radAnzeigeSort: '3' }));
