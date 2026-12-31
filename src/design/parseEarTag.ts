/** Numeric country codes (ISO 3166) of countries cattle usually come from. */
const COUNTRIES: Record<string, string> = {
  '040': 'AT', '056': 'BE', '203': 'CZ', '208': 'DK', '250': 'FR', '276': 'DE',
  '380': 'IT', '442': 'LU', '528': 'NL', '616': 'PL', '756': 'CH',
};

/** Issuer printed on the tag, by federal state. Verified entries only, otherwise the line is omitted. */
const ISSUERS: Record<string, string> = { '09': 'LKV BAY' };

export interface EarTagParts {
  issuer?: string;
  /** Small line, for example "DE 09 000" */
  prefix: string;
  /** Large digits, for example "00 417" */
  number: string;
}

/** Parses an ear tag in any common notation. Returns undefined if unknown. */
export function parseEarTag(query: string): EarTagParts | undefined {
  const text = query.toUpperCase().replace(/[\s.\-/]/g, '');
  const matches = /^([A-Z]{2}|\d{3}(?=\d{12}$))?(\d{8,12})$/.exec(text);
  if (!matches) return undefined;
  const code = matches[1];
  let digits = matches[2]!;
  const country = code === undefined ? 'DE' : /\d/.test(code) ? COUNTRIES[code] : code;
  if (!country) return undefined;
  if (country === 'DE') {
    digits = digits.replace(/^00(?=\d{10}$)/, '');
    if (digits.length !== 10) return undefined;
  } else if (code === undefined) return undefined;

  const head = digits.slice(0, -5);
  const tail = digits.slice(-5);
  const issuer = country === 'DE' ? ISSUERS[head.slice(0, 2)] : undefined;
  return {
    ...(issuer ? { issuer } : {}),
    prefix: country === 'DE' ? `DE ${head.slice(0, 2)} ${head.slice(2)}` : `${country} ${head}`,
    number: `${tail.slice(0, 2)} ${tail.slice(2)}`,
  };
}

/** One spelling per animal, for example "DE0900000417", whatever notation was typed, linked or scanned. */
export function earTagKey(text: string): string {
  const tag = parseEarTag(text);
  return tag ? (tag.prefix + tag.number).replace(/\s/g, '') : text.toUpperCase().replace(/[^A-Z0-9]/g, '');
}
