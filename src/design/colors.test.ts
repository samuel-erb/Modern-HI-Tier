import { expect, test } from 'vitest';
import { type Color, colors, darkColors } from './colors';

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

const PALETTES = { light: colors, dark: darkColors };

function contrast(a: Color, b: Color, palette: Record<Color, string>): number {
  const [light, dark] = [luminance(palette[a]), luminance(palette[b])].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

test.each<[Color, Color]>([
  ['ink', 'background'],
  ['ink', 'surface'],
  ['ink', 'selected'],
  ['muted', 'background'],
  ['muted', 'surface'],
  ['muted', 'selected'],
  ['action', 'background'],
  ['action', 'surface'],
  ['action', 'selected'],
  ['surface', 'action'],
  ['surface', 'disabled'],
  ['surface', 'ink'],
  ['danger', 'background'],
  ['danger', 'surface'],
])('text %s on %s reaches 4.5:1', (text, background) => {
  for (const palette of Object.values(PALETTES)) expect(contrast(text, background, palette)).toBeGreaterThanOrEqual(4.5);
});

test('field borders reach 3:1', () => {
  for (const palette of Object.values(PALETTES)) {
    expect(contrast('muted', 'surface', palette)).toBeGreaterThanOrEqual(3);
    expect(contrast('muted', 'background', palette)).toBeGreaterThanOrEqual(3);
  }
});

test('the ear tag is readable', () => expect(contrast('ink', 'tag', colors)).toBeGreaterThanOrEqual(4.5));
