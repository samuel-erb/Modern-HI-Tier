import { HitError } from './errors';

const TIMEOUT_MS = 60_000;

/** Never retries: after an unclear answer the user has to check what HI-Tier has stored. */
export async function request(url: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(url, { ...init, credentials: 'same-origin', signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new HitError('network');
  }
}

/** Reads the body. A connection lost halfway counts as a network error, too. */
export async function readBytes(response: Response): Promise<ArrayBuffer> {
  try {
    return await response.arrayBuffer();
  } catch {
    throw new HitError('network');
  }
}
