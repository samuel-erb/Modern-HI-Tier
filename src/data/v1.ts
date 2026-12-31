import { basePath } from '../app/address';
import { assertAccepted, HitError } from './errors';
import { readBytes, request } from './request';
import { isSignInPage, readNotices } from './v1Page';
import { decode, encodeForm } from './windows1252';

/** Buttons that only display data. Everything else is refused, so a query can never change anything. */
const READ_BUTTONS = ['Anzeigen', 'Daten anzeigen', 'Suchen', 'Zählen'] as const;
export type ReadButton = (typeof READ_BUTTONS)[number];

async function load(url: string, init?: RequestInit): Promise<Document> {
  const response = await request(url, init);
  if (!response.ok) throw new HitError('unexpected', [], `status ${response.status}`);
  const doc = new DOMParser().parseFromString(decode(await readBytes(response)), 'text/html');
  if (isSignInPage(doc)) throw new HitError('session-expired');
  return doc;
}

/** Opens a V.1 page without submitting anything. */
export const openV1 = (page: string): Promise<Document> => load(basePath(location) + page);

/**
 * Opens a V.1 page, fills in its form and presses a display button, like a user would.
 * Fields not given keep the value HI-Tier filled in, null unchecks or omits a field.
 */
export async function queryV1(
  page: string,
  button: ReadButton,
  values: Record<string, string | null> = {},
): Promise<Document> {
  if (!READ_BUTTONS.includes(button)) throw new HitError('unexpected', [], 'button not allowed');
  const url = basePath(location) + page;
  const doc = await openV1(page);
  const submit = [...doc.querySelectorAll<HTMLInputElement>('input[type=submit]')].find(
    (input) => input.value.trim() === button,
  );
  if (!submit?.form) throw new HitError('unexpected', [], `button not found: ${button}`);

  const { form } = submit;
  const target = new URL(form.getAttribute('action') || page, new URL(url, location.origin));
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

  const result = await load(target.pathname + target.search, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: encodeForm([...fields].filter((field): field is [string, string] => typeof field[1] === 'string')),
  });
  assertAccepted(readNotices(result));
  return result;
}
