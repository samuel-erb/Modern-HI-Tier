import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { readEarTagStock } from './earTags';

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');
const cell = (number: number, text: string) => `<td>DE 09 000 0000${number}<br><a href="l_gebu.asp">${text}</a></td>`;
const page = (...cells: string[]) => parse(`<table><tr><td>Serie<table><tr>${cells.join('')}</tr></table></td></tr></table>`);

test('suggests the tag after the latest birth and skips older gaps', () => {
  expect(readEarTagStock(page(cell(1, 'neue Geburtsmeldung'), cell(2, 'Geburt 30.12.2025'), cell(3, 'Geburt 02.01.2026'), cell(4, 'Geburt 01.02.2025'), cell(5, 'neue Geburtsmeldung')))).toEqual({
    open: ['DE 09 000 00001', 'DE 09 000 00005'],
    next: 'DE 09 000 00005',
  });
});

test('falls back to a gap and copes with an empty stock', () => {
  expect(readEarTagStock(page(cell(1, 'neue Geburtsmeldung'), cell(2, 'Geburt 30.12.2025'))).next).toBe('DE 09 000 00001');
  expect(readEarTagStock(page(cell(2, 'Geburt 30.12.2025')))).toEqual({ open: [] });
});

test('reads the page as HI-Tier sends it', () => {
  const { open, next } = readEarTagStock(parse(readFileSync('src/fixtures/v1/ear-tags-open.html', 'utf8')));
  expect(open.length).toBeGreaterThan(0);
  expect(open).toContain(next);
});
