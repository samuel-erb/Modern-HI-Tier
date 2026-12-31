import { expect, test } from 'vitest';
import { type Farbe, farben } from './farben';

function helligkeit(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const wert = parseInt(hex.slice(i, i + 2), 16) / 255;
    return wert <= 0.04045 ? wert / 12.92 : ((wert + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function kontrast(a: Farbe, b: Farbe): number {
  const [hell, dunkel] = [helligkeit(farben[a]), helligkeit(farben[b])].sort((x, y) => y - x) as [number, number];
  return (hell + 0.05) / (dunkel + 0.05);
}

test.each<[Farbe, Farbe]>([
  ['tinte', 'grund'],
  ['tinte', 'flaeche'],
  ['tinte', 'gewaehlt'],
  ['tinte', 'marke'],
  ['gedaempft', 'grund'],
  ['gedaempft', 'flaeche'],
  ['gedaempft', 'gewaehlt'],
  ['aktion', 'grund'],
  ['aktion', 'flaeche'],
  ['aktion', 'gewaehlt'],
  ['flaeche', 'aktion'],
  ['flaeche', 'inaktiv'],
  ['flaeche', 'tinte'],
  ['warnung', 'grund'],
  ['warnung', 'flaeche'],
])('Text %s auf %s erreicht 4,5:1', (text, grund) => {
  expect(kontrast(text, grund)).toBeGreaterThanOrEqual(4.5);
});

test('Feldränder erreichen 3:1', () => {
  expect(kontrast('gedaempft', 'flaeche')).toBeGreaterThanOrEqual(3);
  expect(kontrast('gedaempft', 'grund')).toBeGreaterThanOrEqual(3);
});
