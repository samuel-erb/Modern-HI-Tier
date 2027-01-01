/**
 * Reads the barcode on German ear tags: Interleaved 2 of 5 with 12 digits. The first 10 are the ear tag,
 * then follows one more digit and a check digit. Safari cannot read barcodes itself.
 */

/** Wide elements of each digit, by position */
const DIGITS = ['0011 0', '1000 1', '0100 1', '1100 0', '0010 1', '1010 0', '0110 0', '0001 1', '1001 0', '0101 0'].map((text) => text.replace(' ', ''));
const LENGTH = 12;
/** Start: four narrow elements. Stop: wide bar, narrow gap, narrow bar. */
const ELEMENTS = 4 + LENGTH * 5 + 3;

const BLOCK = 16;
/** Less difference between light and dark is noise. */
const MIN_CONTRAST = 24;

/** Widths of the alternating light and dark runs, starting with a dark one. The threshold follows the light along the line. */
function darkAndLightRuns(line: ArrayLike<number>): number[] {
  const blocks = Math.ceil(line.length / BLOCK);
  const lows = new Float32Array(blocks).fill(255);
  const highs = new Float32Array(blocks);
  for (let i = 0; i < line.length; i++) {
    const block = (i / BLOCK) | 0;
    lows[block] = Math.min(lows[block]!, line[i]!);
    highs[block] = Math.max(highs[block]!, line[i]!);
  }
  const edges: number[] = [];
  let dark = false;
  for (let block = 0; block < blocks; block++) {
    let low = 255;
    let high = 0;
    for (let near = Math.max(0, block - 2); near <= Math.min(blocks - 1, block + 2); near++) {
      low = Math.min(low, lows[near]!);
      high = Math.max(high, highs[near]!);
    }
    const threshold = high - low < MIN_CONTRAST ? -1 : (low + high) / 2;
    for (let i = block * BLOCK; i < Math.min(line.length, (block + 1) * BLOCK); i++) {
      if (line[i]! < threshold === dark) continue;
      const before = line[i - 1] ?? line[i]!;
      const step = line[i]! - before;
      // Between two pixels, which matters if the bars are only a few pixels wide.
      edges.push(step === 0 ? i : i - 1 + Math.min(1, Math.max(0, (threshold - before) / step)));
      dark = !dark;
    }
  }
  return edges.slice(1).map((edge, i) => edge - edges[i]!);
}

/** The two widest of five elements carry the digit. Undefined if they do not stand out. */
function readDigit(widths: number[], start: number): number | undefined {
  const elements = [0, 2, 4, 6, 8].map((offset) => widths[start + offset]!);
  const sorted = [...elements].sort((a, b) => b - a);
  if (sorted[1]! < sorted[2]! * 1.35) return undefined;
  const digit = DIGITS.indexOf(elements.map((width) => (width >= sorted[1]! ? '1' : '0')).join(''));
  return digit < 0 ? undefined : digit;
}

export function hasValidCheckDigit(code: string): boolean {
  const sum = [...code].reverse().reduce((total, digit, i) => total + Number(digit) * (i % 2 === 0 ? 1 : 3), 0);
  return sum % 10 === 0;
}

function readAt(widths: number[], start: number): string | undefined {
  const narrow = (widths[start]! + widths[start + 1]! + widths[start + 2]! + widths[start + 3]!) / 4;
  for (let i = 0; i < 4; i++) if (Math.abs(widths[start + i]! - narrow) > narrow * 0.6) return undefined;
  const stop = start + ELEMENTS - 3;
  if (widths[stop]! < widths[stop + 1]! * 1.35 || widths[stop]! < widths[stop + 2]! * 1.35) return undefined;
  // Empty space on both sides, so a part of a longer code is not taken for a whole one.
  const space = widths[stop]! * 1.3;
  if ((widths[start - 1] ?? Infinity) < space || (widths[start + ELEMENTS] ?? Infinity) < space) return undefined;
  let code = '';
  for (let pair = start + 4; pair < stop; pair += 10) {
    // Bars carry one digit, the gaps between them the next one.
    for (const offset of [0, 1]) {
      const digit = readDigit(widths, pair + offset);
      if (digit === undefined) return undefined;
      code += digit;
    }
  }
  return hasValidCheckDigit(code) ? code : undefined;
}

/** Reads one line of brightness values, in either direction. */
export function readLine(line: ArrayLike<number>): string | undefined {
  const runs = darkAndLightRuns(line);
  // The reversed line has to start with a dark run, too.
  const reversed = (runs.length % 2 === 0 ? runs.slice(0, -1) : runs).slice().reverse();
  for (const widths of [runs, reversed]) {
    for (let start = 0; start + ELEMENTS <= widths.length; start += 2) {
      const code = readAt(widths, start);
      if (code) return code;
    }
  }
  return undefined;
}

export interface Picture {
  width: number;
  height: number;
  /** Red, green, blue, alpha */
  data: ArrayLike<number>;
}

const SPACING = 12;
/** A number only counts if this many lines agree. */
const AGREEING = 3;

/** Reads a German ear tag from a picture, along lines tilted by the given degrees and across them. */
export function readEarTagCode(picture: Picture, angles: number[]): string | undefined {
  const { width, height, data } = picture;
  const votes = new Map<string, number>();
  for (const upright of [false, true]) {
    const length = upright ? height : width;
    const across = upright ? width : height;
    for (const angle of angles) {
      const slope = Math.tan((angle * Math.PI) / 180);
      for (let offset = SPACING / 2; offset < across; offset += SPACING) {
        const line: number[] = [];
        for (let i = 0; i < length; i++) {
          const j = Math.round(offset + (i - length / 2) * slope);
          if (j < 0 || j >= across) continue;
          // Green: black print stands out best from the yellow tag.
          line.push(data[(upright ? i * width + j : j * width + i) * 4 + 1]!);
        }
        const code = readLine(line);
        if (code) votes.set(code, (votes.get(code) ?? 0) + 1);
      }
    }
  }
  const [best, second] = [...votes].sort((a, b) => b[1] - a[1]);
  if (!best || best[1] < AGREEING || (second && second[1] * 2 > best[1])) return undefined;
  // The first two digits are the federal state.
  return /^(0[1-9]|1[0-6])/.test(best[0]) ? `DE${best[0].slice(0, 10)}` : undefined;
}
