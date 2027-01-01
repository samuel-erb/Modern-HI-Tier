const decoder = new TextDecoder('windows-1252');

const byteOf = new Map(Array.from({ length: 256 }, (_, byte) => [decoder.decode(Uint8Array.of(byte)), byte]));

export const decode = (bytes: ArrayBuffer): string => decoder.decode(bytes);

/** Bytes of a text. Characters outside the charset become question marks. */
export const encode = (text: string) => Uint8Array.from(text, (char) => byteOf.get(char) ?? 63);

function encodeText(text: string): string {
  return Array.from(text.replace(/\r\n|\r|\n/g, '\r\n'), (char) => {
    if (/[A-Za-z0-9*\-._]/.test(char)) return char;
    if (char === ' ') return '+';
    const byte = byteOf.get(char);
    // Browsers send characters outside the charset as numeric references.
    if (byte === undefined) return encodeText(`&#${char.codePointAt(0)};`);
    return `%${byte.toString(16).toUpperCase().padStart(2, '0')}`;
  }).join('');
}

/** Encodes form fields the way a browser does on a windows-1252 page. URLSearchParams would send UTF-8. */
export const encodeForm = (fields: Iterable<readonly [string, string]>): string =>
  Array.from(fields, ([name, value]) => `${encodeText(name)}=${encodeText(value)}`).join('&');
