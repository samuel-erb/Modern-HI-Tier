import { queryV1 } from './v1';
import { emptied, readRows } from './v1Page';

/** What the numbers of the checks mean, in the words of HI-Tier */
export const readRules = (page: Document): Map<string, string> =>
  new Map(readRows(page, ['Plausi.Nr', 'Fehlertext'] as const).map((row) => [row['Plausi.Nr'].text, row.Fehlertext.text]));

export async function loadRules(numbers: string[]): Promise<Map<string, string>> {
  if (numbers.length === 0) return new Map();
  return readRules(
    await queryV1('plaulist.asp', 'Anzeigen', (page) => ({
      ...emptied(page.querySelector<HTMLInputElement>('input[name=txtPlausiVB]')?.form),
      txtPlausiVB: numbers.join(','),
      radAnzeigeGrenz: '0',
      // Without field names
      radAnzeigeAusw: '2',
      radAnzeigeSort: '0',
    })),
  );
}
