import { type Code, loadCodes } from './codes';
import { loadHerd } from './herd';

export const loadBreeds = async (): Promise<Code[]> =>
  [...(await loadCodes('RASSE'))].sort((a, b) => a.name.localeCompare(b.name, 'de'));

/** Breeds of the current herd, most frequent first */
export async function suggestBreeds(): Promise<string[]> {
  const counts = new Map<string, number>();
  for (const { breed } of await loadHerd()) if (breed) counts.set(breed, (counts.get(breed) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([code]) => code);
}
