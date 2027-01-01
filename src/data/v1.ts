import { basePath } from '../app/address';
import { assertAccepted, HitError, type Notice } from './errors';
import { forgetHerd } from './herdCache';
import { readBytes, request } from './request';
import { markActivity } from './session';
import { isSignInPage, readNotices } from './v1Page';
import { decode, encodeForm } from './windows1252';

type Values = Record<string, string | null>;

/** Buttons that only display data. Everything else is refused, so a query can never change anything. */
const READ_BUTTONS = ['Anzeigen', 'Alle anzeigen', 'kurz, nur aktuelle', 'Daten anzeigen', 'Suchen', 'Zählen'] as const;
export type ReadButton = (typeof READ_BUTTONS)[number];

/** Requests a page and decodes it. With a body it submits a form. Does not care whether the user is signed in. */
export async function fetchV1(url: string, body?: string | FormData): Promise<Document> {
  const response = await request(
    url,
    body === undefined
      ? {}
      : body instanceof FormData
        ? // HI-Tier silently ignores a file that does not come from the page with the upload form.
          { method: 'POST', body, referrer: new URL(url, location.origin).href }
        : { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body },
  );
  if (!response.ok) throw new HitError('unexpected', [], `status ${response.status}`);
  return new DOMParser().parseFromString(decode(await readBytes(response)), 'text/html');
}

async function load(url: string, body?: string | FormData): Promise<Document> {
  const doc = await fetchV1(url, body);
  if (isSignInPage(doc)) throw new HitError('session-expired');
  markActivity();
  return doc;
}

type SubmitButton = HTMLInputElement | HTMLButtonElement;

/** Newer V.1 pages use button elements, whose label differs from the value they send. */
const findButton = (root: ParentNode, label: string) =>
  [...root.querySelectorAll<SubmitButton>('input[type=submit], button[type=submit]')].find(
    (button) => (button instanceof HTMLInputElement ? button.value : (button.textContent ?? '')).trim() === label,
  );

/** Opens a V.1 page without submitting anything. */
export const openV1 = (page: string): Promise<Document> => load(basePath(location) + page);

/**
 * Reads what a browser would send when the button is pressed. The form itself stays unchanged.
 * Fields not given keep the value HI-Tier filled in, null unchecks or omits a field.
 */
export function readForm(form: HTMLFormElement, page: string, button: string, values: Values): { url: string; body: string } {
  const { url, fields } = collectFields(form, page, button, values);
  return { url, body: encodeForm([...fields].filter((field): field is [string, string] => typeof field[1] === 'string')) };
}

function collectFields(form: HTMLFormElement, page: string, button: string, values: Values): { url: string; fields: FormData } {
  const submit = findButton(form, button);
  if (!submit) throw new HitError('unexpected', [], `button not found: ${button}`);

  const target = new URL(form.getAttribute('action') || page, new URL(basePath(location) + page, location.origin));
  if (target.origin !== location.origin || !target.pathname.startsWith(basePath(location))) {
    throw new HitError('unexpected', [], 'form leaves the reporting program');
  }

  const fields = new FormData(form);
  for (const [name, value] of Object.entries(values)) {
    if (!form.querySelector(`[name="${CSS.escape(name)}"]`)) throw new HitError('unexpected', [], `field not found: ${name}`);
    if (value === null) fields.delete(name);
    else fields.set(name, value);
  }
  fields.append(submit.name, submit.value);
  return { url: target.pathname + target.search, fields };
}

let queue: Promise<unknown> = Promise.resolve();

/** Runs one task after the other. Tasks must not enqueue others and wait for them. */
export function enqueue<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task);
  queue = result.catch(() => undefined);
  return result;
}

/**
 * Opens a V.1 page, fills in its form and presses a display button, like a user would.
 * HI-Tier remembers the page opened last and returns an empty form if it is opened again directly.
 * So each query comes from the menu, and queries run one after the other.
 */
export const queryV1 = (page: string, button: ReadButton, values: Values | ((page: Document) => Values) = {}): Promise<Document> =>
  enqueue(() => runQuery(page, button, values));

/** Opens a page with the values HI-Tier fills in for the signed-in farm. */
export const openFormV1 = (page: string): Promise<Document> =>
  enqueue(async () => {
    await openV1('menue.asp');
    return openV1(page);
  });

const WRITE_BUTTONS = ['Einfügen', 'Stornieren', 'Bestätigen', 'Speichern / Stornieren', 'Ändern / Speichern', 'Ändern/Speichern'] as const;

/**
 * Presses a button of an opened page, use only within enqueue. This is the only way to change data at HI-Tier.
 * If no usable answer arrives after sending a change, the error is "uncertain" and must not lead to a second attempt.
 */
export async function pressV1(
  doc: Document,
  page: string,
  button: (typeof WRITE_BUTTONS)[number] | ReadButton,
  values: Record<string, string | null> = {},
): Promise<Document> {
  const form = findButton(doc, button)?.form;
  if (!form) throw new HitError('unexpected', [], `button not found: ${button}`);
  const { url, body } = readForm(form, page, button, values);
  return send(url, body, WRITE_BUTTONS.some((write) => write === button));
}

/** Sends a file of reports. "Testen" only checks how the file is built, the other buttons change data. Use only within enqueue. */
export async function uploadV1(page: string, button: 'Testen' | 'Einfügen' | 'Ändern' | 'Stornieren', values: Values, field: string, file: File): Promise<Document> {
  await openV1('menue.asp');
  const form = findButton(await openV1(page), button)?.form;
  if (!form?.querySelector(`input[type=file][name=${field}]`)) throw new HitError('unexpected', [], `upload not found: ${button}`);
  const { url, fields } = collectFields(form, page, button, values);
  fields.set(field, file);
  return send(url, fields, button !== 'Testen');
}

async function send(url: string, body: string | FormData, writes: boolean): Promise<Document> {
  try {
    return await load(url, body);
  } catch (error) {
    const lost = error instanceof HitError && (error.kind === 'network' || error.kind === 'unexpected');
    throw lost && writes ? new HitError('uncertain', [], error.message) : error;
  } finally {
    // Also after a failure, because the report may have arrived.
    if (writes) forgetHerd();
  }
}

async function runQuery(
  page: string,
  button: ReadButton,
  values: Values | ((page: Document) => Values),
): Promise<Document> {
  if (!READ_BUTTONS.includes(button)) throw new HitError('unexpected', [], 'button not allowed');
  await openV1('menue.asp');
  const doc = await openV1(page);
  const form = findButton(doc, button)?.form;
  if (!form) throw new HitError('unexpected', [], `button not found: ${button}`);
  const { url, body } = readForm(form, page, button, typeof values === 'function' ? values(doc) : values);
  const result = await load(url, body);
  assertAccepted(readNotices(result));
  return result;
}

/** Sends a change. What counts is what HI-Tier shows afterwards, as its answer may be lost or unclear. Use only within enqueue. */
export async function sendAndCheck(send: () => Promise<Document>, isDone: () => Promise<boolean>): Promise<void> {
  let notices: Notice[] = [];
  try {
    notices = readNotices(await send());
  } catch (error) {
    if (!(error instanceof HitError) || (error.kind !== 'uncertain' && error.kind !== 'unexpected')) throw error;
  }
  const done = await isDone().catch(() => {
    throw new HitError('uncertain');
  });
  if (!done) throw new HitError('rejected', notices.filter(({ severity }) => severity !== 'success'));
}
