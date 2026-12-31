import { expect, test } from 'vitest';
import forms from '../../docs/v1/forms.json';
import menuLinks from '../../docs/v1/menuLinks.json';
import { catalog } from './catalog';

const entriesFor = (page: string) =>
  catalog.filter((feature) => feature.pages.includes(page)).map((feature) => feature.id);

const duplicates = (values: string[]) => values.filter((value, index) => values.indexOf(value) !== index);

test('every V.1 menu link belongs to exactly one feature', () => {
  const targets = [...new Set(menuLinks.map((link) => link[2]!))];
  expect(targets.length).toBeGreaterThan(100);
  expect(targets.filter((target) => entriesFor(target).length !== 1)).toEqual([]);
});

test('every recorded form page belongs to exactly one feature', () => {
  expect(forms.length).toBe(107);
  expect(forms.map((f) => f.page).filter((page) => entriesFor(page).length !== 1)).toEqual([]);
});

test('the catalog only contains pages found in V.1', () => {
  // pinlost.asp is only linked on the sign-in page, not in the menu.
  const known = new Set([...menuLinks.map((link) => link[2]), ...forms.map((f) => f.page), 'pinlost.asp']);
  expect(catalog.flatMap((f) => f.pages).filter((page) => !known.has(page))).toEqual([]);
});

test('ids and titles are unique', () => {
  expect(duplicates(catalog.map((f) => f.id))).toEqual([]);
  expect(duplicates(catalog.map((f) => f.title))).toEqual([]);
});
