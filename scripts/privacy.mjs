// Erfundene Nummern, die in Tests und Doku erlaubt sind (nur Ziffern, ohne 276).
const ALLOWED = new Set(['0912345678', '000912345678']);
// Nummernkreis der Testdaten: Ohrmarken DE 09 000 00001 ff., Betriebe 09 000 000 0001 ff.
const TESTKREIS = /^(?:(?:00)?0900000\d{3}|090000000\d{3})$/;

const PATTERNS = [
  // Ohrmarke alphanumerisch: DE 09 123 45678
  /(?<![A-Za-z0-9])DE[ .]?\d{2}[ .]?\d{3}[ .]?\d{5}(?!\d)/g,
  // Ohrmarke oder Betriebsnummer 15-stellig: 276 + 12 Ziffern
  /(?<!\d)276[ .]?(?:\d[ .]?){11}\d(?!\d)/g,
  // Betriebsnummer 12-stellig: 09 000 000 0001
  /(?<!\d)\d{2}[ .]?\d{3}[ .]?\d{3}[ .]?\d{4}(?!\d)/g,
];

/** Liefert Zeilennummern mit möglichen echten Nummern, nie die Nummer selbst. */
export function findNumbers(text) {
  const lines = [];
  text.split('\n').forEach((line, index) => {
    const hit = PATTERNS.some((pattern) =>
      [...line.matchAll(pattern)].some(([match]) => {
        const digits = match.replace(/\D/g, '');
        const nummer = digits.length === 15 ? digits.slice(3) : digits;
        return !ALLOWED.has(nummer) && !TESTKREIS.test(nummer);
      }),
    );
    if (hit) lines.push(index + 1);
  });
  return lines;
}
