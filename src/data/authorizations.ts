import { assertAccepted, HitError, type Notice } from './errors';
import { enqueue, openV1, pressV1 } from './v1';
import { clean, readNotices, readRows } from './v1Page';

export interface Authorization {
  /** 15 digits */
  number: string;
  /** "11" */
  type: string;
  from: string;
  /** Empty until revoked */
  until: string;
  /** Empty if the other side has not agreed to show it */
  name: string;
}

export interface Authorizations {
  list: Authorization[];
  types: { value: string; text: string }[];
}

const PAGE = 'btr_zsv.asp';

/** "11 - VHT Vollmacht für Hoftierarzt (P) / Halter (C)" becomes "Vollmacht für Hoftierarzt". */
const typeName = (text: string) => clean(text).replace(/^\d+ - \w+ /, '').replace(/ \(P\).*$/, '');

export function readAuthorizations(page: Document): Authorizations {
  const select = page.querySelector<HTMLSelectElement>('select[name=codeTypZuo]');
  if (!select) throw new HitError('unexpected', [], 'no types of authorization');
  const rows = readRows(page, ['Art', 'Vollmacht-nehmer', 'Beginn (gültig von)', 'Ende (gültig bis)', 'Name, Anschrift,Kontakt *1)'] as const);
  return {
    types: [...select.options].filter(({ value }) => value !== '').map(({ value, text }) => ({ value, text: typeName(text) })),
    list: rows.map((row) => {
      const until = row['Ende (gültig bis)'].text;
      const name = row['Name, Anschrift,Kontakt *1)'].text;
      return {
        number: row['Vollmacht-nehmer'].text,
        type: /^\d+/.exec(row.Art.text)?.[0] ?? '',
        from: row['Beginn (gültig von)'].text.split(' ')[0]!,
        until: until === 'offen' ? '' : until.split(' ')[0]!,
        name: name === 'nicht freigegeben' ? '' : name,
      };
    }),
  };
}

async function load(): Promise<Authorizations> {
  await openV1('menue.asp');
  const page = await pressV1(await openV1(PAGE), PAGE, 'Alle anzeigen');
  assertAccepted(readNotices(page));
  return readAuthorizations(page);
}

export const loadAuthorizations = (): Promise<Authorizations> => enqueue(load);

const same = (a: Pick<Authorization, 'number' | 'type'>, b: Pick<Authorization, 'number' | 'type'>) => a.number === b.number && a.type === b.type;

/** Sends a change. What counts is the list HI-Tier shows afterwards, as its answer may be lost or unclear. */
async function change(send: () => Promise<Document>, isDone: (list: Authorization[]) => boolean): Promise<void> {
  let notices: Notice[] = [];
  try {
    notices = readNotices(await send());
  } catch (error) {
    if (!(error instanceof HitError) || (error.kind !== 'uncertain' && error.kind !== 'unexpected')) throw error;
  }
  const after = await load().catch(() => {
    throw new HitError('uncertain');
  });
  if (!isDone(after.list)) throw new HitError('rejected', notices.filter(({ severity }) => severity !== 'success'));
}

/** Without dates it starts today and lasts until it is revoked. */
export const grantAuthorization = (wanted: Omit<Authorization, 'name'>): Promise<void> =>
  enqueue(async () => {
    if ((await load()).list.some((entry) => same(entry, wanted))) {
      throw new HitError('rejected', [{ severity: 'error', texts: ['Diese Vollmacht gibt es schon. Widerrufe sie zuerst, wenn du sie ändern möchtest.'] }]);
    }
    await openV1('menue.asp');
    const page = await openV1(PAGE);
    await change(
      () =>
        pressV1(page, PAGE, 'Einfügen', {
          txtBnrNehmerP: wanted.number.replace(/^276/, ''),
          codeTypZuo: wanted.type,
          txtZuoVon: wanted.from,
          txtZuoBis: wanted.until,
        }),
      (list) => list.some((entry) => same(entry, wanted)),
    );
  });

export const revokeAuthorization = (entry: Authorization): Promise<void> =>
  enqueue(async () => {
    const isEntry = (other: Authorization) => same(other, entry) && other.from === entry.from;
    await openV1('menue.asp');
    const found = await pressV1(await openV1(PAGE), PAGE, 'Suchen', {
      txtBnrNehmerP: entry.number.replace(/^276/, ''),
      codeTypZuo: entry.type,
      txtZuoVon: entry.from,
      txtZuoBis: '',
    });
    assertAccepted(readNotices(found));
    // HI-Tier cancels what its form shows, so that has to be this entry and nothing else.
    const { list } = readAuthorizations(found);
    const field = (name: string) => found.querySelector<HTMLInputElement | HTMLSelectElement>(`[name=${name}]`)?.value.replace(/\s/g, '');
    const shown = `276${field('txtBnrNehmerP')}` === entry.number && field('codeTypZuo') === entry.type && field('txtZuoVon') === entry.from;
    if (list.length !== 1 || !isEntry(list[0]!) || !shown) throw new HitError('unexpected', [], 'authorization not found');
    await change(() => pressV1(found, PAGE, 'Stornieren'), (after) => !after.some(isEntry));
  });
