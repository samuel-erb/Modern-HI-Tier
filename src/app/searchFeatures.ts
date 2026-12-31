import { type Feature, catalog } from '../catalog/catalog';
import { pageNames } from '../catalog/pageNames';

export const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const entries = catalog.map((feature) => ({
  feature,
  title: normalize(feature.title),
  haystack: normalize([feature.title, feature.area, ...feature.terms, ...feature.pages.map((s) => pageNames[s] ?? '')].join(' ')),
}));

/** Finds features by new and legacy names. Title matches come first. */
export function searchFeatures(query: string): Feature[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const rank = (title: string) => (title.startsWith(words[0]!) ? 0 : title.includes(words[0]!) ? 1 : 2);
  return entries
    .filter(({ haystack }) => words.every((word) => haystack.includes(word)))
    .sort((a, b) => rank(a.title) - rank(b.title))
    .map(({ feature }) => feature);
}
