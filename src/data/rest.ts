import { basePath } from '../app/address';
import { assertAccepted, HitError, type Notice, type Severity } from './errors';
import { readBytes, request } from './request';

/** Identifies a REST session. Contains no PIN. */
export interface RestSession {
  farm: string;
  subUser: string;
  secret: string;
}

const SEVERITIES: Record<number, Severity> = { 0: 'success', 1: 'hint', 2: 'question' };

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** Collects messages at any depth. Unknown severities count as errors. */
export function readMessages(body: unknown): Notice[] {
  if (!isObject(body)) return [];
  const { schwere, text } = body;
  const own: Notice[] =
    typeof schwere === 'number' ? [{ severity: SEVERITIES[schwere] ?? 'error', texts: typeof text === 'string' ? [text] : [] }] : [];
  return [...own, ...Object.values(body).flatMap(readMessages)];
}

function findSecret(body: unknown): string | undefined {
  if (!isObject(body)) return undefined;
  if (typeof body.cache_secret === 'string' && body.cache_secret) return body.cache_secret;
  for (const value of Object.values(body)) {
    const secret = findSecret(value);
    if (secret) return secret;
  }
  return undefined;
}

const endpoint = (path: string) => `${basePath(location).slice(0, -1)}3/api/hit/${path}`;

const identity = (farm: string, subUser: string): Record<string, string> => ({
  'hit-bnr': farm,
  ...(subUser ? { 'hit-mbn': subUser } : {}),
});

async function call(url: string, init: RequestInit): Promise<unknown> {
  const response = await request(url, init);
  let body: unknown;
  try {
    body = JSON.parse(new TextDecoder().decode(await readBytes(response)));
  } catch (error) {
    if (error instanceof HitError) throw error;
    throw new HitError('unexpected', [], `no JSON, status ${response.status}`);
  }
  const notices = readMessages(body);
  if (notices.some(({ texts }) => texts.some((text) => text.startsWith('Anmeldung erforderlich')))) {
    throw new HitError('session-expired');
  }
  assertAccepted(notices);
  if (!response.ok) throw new HitError('unexpected', notices, `status ${response.status}`);
  return body;
}

export interface RestQuery {
  entity: string;
  columns: readonly string[];
  condition?: string;
  subcodes?: string;
}

const queryUrl = ({ entity, columns, condition, subcodes }: RestQuery) =>
  `${endpoint(encodeURIComponent(entity))}?${new URLSearchParams({
    columns: columns.join(';'),
    ...(condition ? { condition } : {}),
    ...(subcodes ? { subcodes } : {}),
  })}`;

/** The PIN goes into a header once and is not kept. A wrong PIN is never sent twice. */
export async function signInRest(farm: string, subUser: string, pin: string, timeoutSeconds: number): Promise<RestSession> {
  const url = queryUrl({ entity: 'ZUGANG', columns: ['ZUGA_DAT'], subcodes: 'R1' });
  const headers = { ...identity(farm, subUser), 'hit-pin': pin, 'hit-timeout': String(timeoutSeconds) };
  const secret = findSecret(await call(url, { headers }));
  if (!secret) throw new HitError('unexpected', [], 'no session secret');
  return { farm, subUser, secret };
}

const sessionHeaders = ({ farm, subUser, secret }: RestSession) => ({ ...identity(farm, subUser), 'hit-secret': secret });

/** Returns the raw body. HI-Tier does not document its shape, so callers have to validate what they use. */
export const queryRest = (session: RestSession, query: RestQuery): Promise<unknown> =>
  call(queryUrl(query), { headers: sessionHeaders(session) });

/** Ends the session, deletes no data. */
export async function signOutRest(session: RestSession): Promise<void> {
  await call(endpoint('session'), { method: 'DELETE', headers: sessionHeaders(session) });
}
