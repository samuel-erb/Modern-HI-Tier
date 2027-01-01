/** Draws a barcode like the one on ear tags, only for tests. */
const WIDE = ['00110', '10001', '01001', '11000', '00101', '10100', '01100', '00011', '10010', '01010'];

/** Adds the check digit to 11 digits. */
export function withCheckDigit(digits: string): string {
  const sum = [...digits].reverse().reduce((total, digit, i) => total + Number(digit) * (i % 2 === 0 ? 3 : 1), 0);
  return digits + ((10 - (sum % 10)) % 10);
}

/** Widths of bars and gaps in turn, starting with a bar */
export function barcodeWidths(code: string, narrow: number, wide = narrow * 2.5): number[] {
  const widths = [narrow, narrow, narrow, narrow];
  for (let i = 0; i < code.length; i += 2) {
    for (let k = 0; k < 5; k++) for (const digit of [code[i]!, code[i + 1]!]) widths.push(WIDE[Number(digit)]![k] === '1' ? wide : narrow);
  }
  return [...widths, wide, narrow, narrow];
}

/** Picture of a yellow tag with the barcode in the middle, tilted by some degrees */
export function drawBarcode(code: string, { width = 1000, height = 700, narrow = 6, barHeight = 70, tilt = 0, noise = 0 } = {}) {
  const widths = barcodeWidths(code, narrow);
  const total = widths.reduce((sum, value) => sum + value, 0);
  const ends = widths.map((_, i) => widths.slice(0, i + 1).reduce((sum, value) => sum + value, 0));
  const data = new Uint8ClampedArray(width * height * 4);
  const cos = Math.cos((tilt * Math.PI) / 180);
  const sin = Math.sin((tilt * Math.PI) / 180);
  let seed = 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const u = (x - width / 2) * cos + (y - height / 2) * sin + total / 2;
      const v = -(x - width / 2) * sin + (y - height / 2) * cos;
      const index = Math.abs(v) < barHeight / 2 && u >= 0 && u < total ? ends.findIndex((end) => u < end) : 1;
      seed = (seed * 16807) % 2147483647;
      // The light fades towards the right.
      const light = (index % 2 === 0 ? 45 : 205) * (1 - (0.5 * x) / width) + (seed / 2147483647 - 0.5) * noise;
      data.set([light, light, light * 0.2, 255], (y * width + x) * 4);
    }
  }
  return { width, height, data };
}
