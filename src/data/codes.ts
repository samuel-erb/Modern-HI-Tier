import { basePath } from '../app/address';
import { HitError } from './errors';
import { readBytes, request } from './request';

export interface Code {
  code: string;
  name: string;
}

const cached = new Map<string, Promise<Code[]>>();

async function fetchCodes(set: string): Promise<Code[]> {
  const response = await request(`${basePath(location).slice(0, -1)}3/api/datadict/Codes/${encodeURIComponent(set)}`);
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(await readBytes(response)));
  } catch {
    body = undefined;
  }
  const codes = (Array.isArray(body) ? (body as Record<string, unknown>[]) : []).flatMap(({ CODE, CODETEXT }) =>
    typeof CODE === 'string' && typeof CODETEXT === 'string' ? [{ code: CODE, name: CODETEXT }] : [],
  );
  if (!response.ok || codes.length === 0) throw new HitError('unexpected', [], `code list ${set}`);
  return codes;
}

/** Official code list, public and loaded once per page */
export function loadCodes(set: string): Promise<Code[]> {
  let codes = cached.get(set);
  if (!codes) {
    codes = fetchCodes(set).catch((error: unknown) => {
      cached.delete(set);
      throw error;
    });
    cached.set(set, codes);
  }
  return codes;
}
