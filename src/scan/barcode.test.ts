import { expect, test } from 'vitest';
import { hasValidCheckDigit, readEarTagCode, readLine } from './barcode';
import { barcodeWidths, drawBarcode, withCheckDigit } from './drawBarcode';

const CODE = withCheckDigit('09000004170');
const ANGLES = [-12, -6, 0, 6, 12];

test('checks the last digit', () => {
  expect(hasValidCheckDigit(CODE)).toBe(true);
  expect(hasValidCheckDigit(`1${CODE.slice(1)}`)).toBe(false);
});

const toLine = (widths: number[]) => [30, ...widths, 30].flatMap((width, i) => Array<number>(Math.round(width)).fill(i % 2 === 1 ? 40 : 200));

test('reads a line in both directions', () => {
  const line = toLine(barcodeWidths(CODE, 3, 8));
  expect(readLine(line)).toBe(CODE);
  expect(readLine([...line].reverse())).toBe(CODE);
});

test('refuses wrong check digits, parts of longer codes and empty lines', () => {
  const wrong = CODE.slice(0, -1) + ((Number(CODE.at(-1)) + 1) % 10);
  expect(readLine(toLine(barcodeWidths(wrong, 3, 8)))).toBeUndefined();
  expect(readLine(toLine(barcodeWidths(`${CODE}12`, 3, 8)))).toBeUndefined();
  expect(readLine(Array<number>(500).fill(180))).toBeUndefined();
  expect(readLine([])).toBeUndefined();
});

test.each([
  ['straight', {}],
  ['small', { narrow: 3, barHeight: 50 }],
  ['tilted', { tilt: 10 }],
  ['upright', { tilt: 90, height: 1000 }],
  ['upside down', { tilt: 180 }],
  ['noisy', { noise: 50 }],
])('reads a %s ear tag', (_name, options) => {
  expect(readEarTagCode(drawBarcode(CODE, options), ANGLES)).toBe('DE0900000417');
});

test('only accepts German ear tags', () => {
  expect(readEarTagCode(drawBarcode(withCheckDigit('99000004170')), ANGLES)).toBeUndefined();
});
