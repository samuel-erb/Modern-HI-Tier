import { basePath } from '../app/address';
import { HitError } from './errors';
import { loadHerd } from './herd';
import { readBytes, request } from './request';

export interface Breed {
  code: string;
  name: string;
}

let cached: Promise<Breed[]> | undefined;

async function fetchBreeds(): Promise<Breed[]> {
  const response = await request(`${basePath(location).slice(0, -1)}3/api/datadict/Codes/RASSE`);
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(await readBytes(response)));
  } catch {
    body = undefined;
  }
  const breeds = (Array.isArray(body) ? (body as Record<string, unknown>[]) : []).flatMap(({ CODE, CODETEXT }) =>
    typeof CODE === 'string' && typeof CODETEXT === 'string' ? [{ code: CODE, name: CODETEXT }] : [],
  );
  if (!response.ok || breeds.length === 0) throw new HitError('unexpected', [], 'breed list');
  return breeds.sort((a, b) => a.name.localeCompare(b.name, 'de'));
}

/** Official breed list, public and loaded once per page */
export function loadBreeds(): Promise<Breed[]> {
  cached ??= fetchBreeds().catch((error: unknown) => {
    cached = undefined;
    throw error;
  });
  return cached;
}

/** Breeds of the current herd, most frequent first */
export async function suggestBreeds(): Promise<string[]> {
  const counts = new Map<string, number>();
  for (const { breed } of await loadHerd()) if (breed) counts.set(breed, (counts.get(breed) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).map(([code]) => code);
}
