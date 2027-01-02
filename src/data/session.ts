import { basePath, isTestSystem } from '../app/address';
import { assertAccepted, HitError } from './errors';
import { type RestSession, signInRest, signOutRest } from './rest';
import { fetchV1, openFormV1, readForm } from './v1';
import { isSignInPage, readNotices } from './v1Page';

/** The live and the test system share one server and so its browser storage, but not the session. */
const storageKey = (name: string) => `hi-tier-neu.${isTestSystem(location) ? 'test.' : ''}${name}`;

/** The REST secret lives in this tab only and is removed on sign-out. */
const REST_KEY = storageKey('rest');
/** Shared by all tabs of this server, because they share one V.1 session. Holds only times. */
const ACTIVITY_KEY = storageKey('activity');
/** Number of the signed-in farm, also shared by all tabs */
const FARM_KEY = storageKey('farm');

/** Unsent reports, for this tab only. They outlive an expired session, but not signing out. */
export const DRAFTS_KEY = storageKey('drafts');

/** Choices offered by HI-Tier, in minutes */
export const TIMEOUTS = [20, 30, 60] as const;
export type Timeout = (typeof TIMEOUTS)[number];

interface Activity {
  at: number;
  minutes: number;
}

function readActivity(): Activity | undefined {
  try {
    const value = JSON.parse(localStorage.getItem(ACTIVITY_KEY) ?? 'null') as Partial<Activity> | null;
    return typeof value?.at === 'number' && typeof value.minutes === 'number' ? (value as Activity) : undefined;
  } catch {
    return undefined;
  }
}

/** Call after every answer from a signed-in page: HI-Tier counts from the last request. */
export function markActivity(minutes: number = readActivity()?.minutes ?? TIMEOUTS[0]): void {
  localStorage.setItem(ACTIVITY_KEY, JSON.stringify({ at: Date.now(), minutes }));
}

/** Milliseconds until HI-Tier signs out. Undefined if unknown. */
export function remainingTime(): number | undefined {
  const activity = readActivity();
  return activity && activity.at + activity.minutes * 60_000 - Date.now();
}

export function readRestSession(): RestSession | undefined {
  try {
    const value = JSON.parse(sessionStorage.getItem(REST_KEY) ?? 'null') as Partial<RestSession> | null;
    return value?.farm && value.secret ? { farm: value.farm, subUser: value.subUser ?? '', secret: value.secret } : undefined;
  } catch {
    return undefined;
  }
}

/** Forgets the session locally and ends it at HI-Tier as far as possible. Never blocks the user. */
export async function endRestSession(): Promise<void> {
  const session = readRestSession();
  sessionStorage.removeItem(REST_KEY);
  localStorage.removeItem(ACTIVITY_KEY);
  localStorage.removeItem(FARM_KEY);
  if (!session) return;
  const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
  await Promise.race([signOutRest(session).catch(() => undefined), timeout]);
}

/** Returns the 15 digit farm number, or undefined if the input cannot be one. */
export function parseFarm(input: string): string | undefined {
  const digits = input.replace(/[\s.\-]/g, '');
  if (!/^(\d{12}|\d{15})$/.test(digits)) return undefined;
  return digits.length === 12 ? `276${digits}` : digits;
}

/** The signed-in farm, if the app has already learned it */
export const knownFarm = (): string | null => localStorage.getItem(FARM_KEY);

/** Returns the signed-in farm with 15 digits. After a classic sign-in HI-Tier has to tell. */
export async function currentFarm(): Promise<string> {
  const known = knownFarm();
  if (known) return known;
  const page = await openFormV1('bestreg.asp');
  const farm = parseFarm(page.querySelector<HTMLInputElement>('input[name=txtAnzeigeBnr12]')?.value ?? '');
  if (!farm) throw new HitError('unexpected', [], 'farm number not found');
  localStorage.setItem(FARM_KEY, farm);
  return farm;
}

export const findSignInForm = (doc: Document): HTMLFormElement | null =>
  doc.querySelector<HTMLInputElement>('input[name=txtLogonPasswort]')?.form ?? null;

const SUBMIT = 'Anmelden';

export interface SignIn {
  /** 15 digits */
  farm: string;
  subUser: string;
  pin: string;
  minutes: Timeout;
}

/**
 * Signs in to V.1 with the form of the current page, then to REST. The PIN is only passed on, never stored.
 * REST is asked only after V.1 accepted the PIN, so a wrong PIN counts as one failed attempt.
 */
export async function signIn(doc: Document, { farm, subUser, pin, minutes }: SignIn): Promise<void> {
  const form = findSignInForm(doc);
  if (!form) throw new HitError('unexpected', [], 'no sign-in form');
  const { url, body } = readForm(form, 'login.asp', SUBMIT, {
    txtLogonBnr12: subUser ? `${farm}/${subUser}` : farm,
    txtLogonPasswort: pin,
    cboLogonUsrTout: String(minutes),
  });
  const page = await fetchV1(url, body);
  const notices = readNotices(page);
  if (isSignInPage(page)) throw new HitError('rejected', notices);
  assertAccepted(notices);
  if (!page.querySelector('a[href*="logoff.asp" i]')) throw new HitError('unexpected', [], 'not signed in');
  markActivity(minutes);
  localStorage.setItem(FARM_KEY, farm);

  // Without REST the app still works through V.1, so this must not block the sign-in.
  const session = await signInRest(farm, subUser, pin, minutes * 60).catch(() => undefined);
  if (session) sessionStorage.setItem(REST_KEY, JSON.stringify(session));
}

export async function signOut(doc: Document): Promise<void> {
  const link = doc.querySelector('a[href*="logoff.asp" i]')?.getAttribute('href');
  sessionStorage.removeItem(DRAFTS_KEY);
  await endRestSession();
  location.assign(link ? new URL(link, location.href).href : `${basePath(location)}logoff.asp`);
}
