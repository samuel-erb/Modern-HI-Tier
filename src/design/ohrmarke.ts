/** Numerische Länderschlüssel (ISO 3166) der Länder, aus denen Rinder üblicherweise kommen. */
const LAENDER: Record<string, string> = {
  '040': 'AT', '056': 'BE', '203': 'CZ', '208': 'DK', '250': 'FR', '276': 'DE',
  '380': 'IT', '442': 'LU', '528': 'NL', '616': 'PL', '756': 'CH',
};

/** Stelle, die auf der Marke steht, je Bundesland. Nur belegte Angaben, sonst entfällt die Zeile. */
const STELLEN: Record<string, string> = { '09': 'LKV BAY' };

export interface Ohrmarke {
  stelle?: string;
  /** Kleine Zeile, zum Beispiel „DE 09 000“ */
  vorspann: string;
  /** Große Ziffern, zum Beispiel „00 417“ */
  zahl: string;
}

/** Liest eine Ohrmarke in jeder üblichen Schreibweise. Unbekanntes liefert undefined. */
export function leseOhrmarke(eingabe: string): Ohrmarke | undefined {
  const text = eingabe.toUpperCase().replace(/[\s.\-/]/g, '');
  const treffer = /^([A-Z]{2}|\d{3}(?=\d{12}$))?(\d{8,12})$/.exec(text);
  if (!treffer) return undefined;
  const code = treffer[1];
  let ziffern = treffer[2]!;
  const land = code === undefined ? 'DE' : /\d/.test(code) ? LAENDER[code] : code;
  if (!land) return undefined;
  if (land === 'DE') {
    ziffern = ziffern.replace(/^00(?=\d{10}$)/, '');
    if (ziffern.length !== 10) return undefined;
  } else if (code === undefined) return undefined;

  const vorne = ziffern.slice(0, -5);
  const hinten = ziffern.slice(-5);
  const stelle = land === 'DE' ? STELLEN[vorne.slice(0, 2)] : undefined;
  return {
    ...(stelle ? { stelle } : {}),
    vorspann: land === 'DE' ? `DE ${vorne.slice(0, 2)} ${vorne.slice(2)}` : `${land} ${vorne}`,
    zahl: `${hinten.slice(0, 2)} ${hinten.slice(2)}`,
  };
}
