import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import checked from '../fixtures/v1/upload-check.html?raw';
import form from '../fixtures/v1/upload-form.html?raw';
import answer from '../fixtures/v1/upload-result.html?raw';
import { checkReportFile, FILE_KINDS, type Job, PART_SIZE, readFileResult, readReportFile, sendReportFile } from './reportFile';
import { encode } from './windows1252';

const bytes = (text: string) => new TextEncoder().encode(text).buffer as ArrayBuffer;
const line = (number: number) => ({ number, text: `276090000000001;DE 09 000 0000${number % 10};01.01.2027` });
const job = (count: number): Job => ({
  kind: FILE_KINDS[1],
  action: 'Einfügen',
  ignoreColumns: false,
  file: { header: FILE_KINDS[1].columns, lines: Array.from({ length: count }, (_, i) => line(i + 2)) },
});

let uploads: FormData[];
let referrers: (string | undefined)[];
let respond: (sent: FormData) => string;
beforeEach(() => {
  uploads = [];
  referrers = [];
  vi.stubGlobal('location', new URL('https://www3.hi-tier.de/HitCom/menue.asp'));
  vi.stubGlobal('CSS', { escape: (text: string) => text });
  vi.stubGlobal('fetch', async (_url: string, init?: RequestInit) => {
    if (!(init?.body instanceof FormData)) return new Response(encode(form));
    uploads.push(init.body);
    referrers.push(init.referrer);
    return new Response(encode(respond(init.body)));
  });
});
afterEach(() => vi.unstubAllGlobals());

const statistics = (saved: number) => answer.replace(/<table><tr><th>Satz[\s\S]*?<\/table>/, '').replace('gespeichert</td><td>1', `gespeichert</td><td>${saved}`).replace(/(Nachfrage|Fehler), nicht gespeichert<\/td><td>1/g, '$1, nicht gespeichert</td><td>0');

test('reads files from spreadsheets and keeps the line numbers', () => {
  const text = 'BNR15;LOM\r\n\r\n1;ä\r\n;;\r\n2;b\r\n';
  const expected = { header: 'BNR15;LOM', lines: [{ number: 3, text: '1;ä' }, { number: 5, text: '2;b' }] };
  expect(readReportFile(bytes(`\ufeff${text}`))).toEqual(expected);
  expect(readReportFile(encode(text).buffer as ArrayBuffer)).toEqual(expected);
  expect(readReportFile(bytes(''))).toEqual({ header: '', lines: [] });
});

test('assigns the answers to the lines', () => {
  const lines = [line(2), line(7), line(8)];
  const result = readFileResult(new DOMParser().parseFromString(answer, 'text/html'), lines);
  expect(result).toEqual({
    saved: 1,
    remarks: [
      { line: lines[1], state: 'question', texts: ['Für diese Ohrmarkennummer liegt bereits eine Todesmeldung von einem anderen Betrieb vor.'] },
      { line: lines[2], state: 'failed', texts: ['Die angegebene Ohrmarkennummer ist ungültig.'] },
    ],
  });
  expect(() => readFileResult(new DOMParser().parseFromString(answer, 'text/html'), lines.slice(1))).toThrow();
});

test('checks the file without storing anything and from the page HI-Tier expects', async () => {
  respond = () => checked;
  await checkReportFile(job(1));
  expect(uploads[0]!.getAll('cmdSubmit')).toEqual(['Testen']);
  expect(uploads[0]!.get('cboUplMeldung')).toBe('2');
  expect(referrers).toEqual(['https://www3.hi-tier.de/HitCom/l_upload1.asp']);

  respond = () => checked.replace('5 Hinweise', '1 Fehler').replace(/Testen der Daten[^<]*/, 'Passende Spalten fehlen in Überschriftszeile: LOM');
  await expect(checkReportFile(job(1))).rejects.toMatchObject({ notices: [{ texts: ['Passende Spalten fehlen in Überschriftszeile: LOM'] }] });
  // HI-Tier shows the empty form again if it ignored the file.
  respond = () => form;
  await expect(checkReportFile(job(1))).rejects.toMatchObject({ kind: 'unexpected' });
});

test('sends long files in parts and stops at the first unclear answer', async () => {
  const progress: number[] = [];
  respond = () => (uploads.length === 1 ? statistics(PART_SIZE) : form);
  const result = await sendReportFile(job(PART_SIZE * 3), job(PART_SIZE * 3).file.lines, false, (done) => progress.push(done));
  expect(uploads).toHaveLength(2);
  expect(progress).toEqual([0, PART_SIZE]);
  expect(result).toMatchObject({ saved: PART_SIZE, stopped: { error: { kind: 'uncertain' }, from: { number: PART_SIZE + 2 } } });
  expect(uploads[0]!.get('radUplForce')).toBe('0');
});
