import { expect, test } from 'vitest';
import issuesFound from '../fixtures/v1/issues-found.html?raw';
import noIssues from '../fixtures/v1/issues.html?raw';
import news from '../fixtures/v1/news.html?raw';
import reports from '../fixtures/v1/reports.html?raw';
import { isLate, readIssues, readNews, readReports } from './today';

const parse = (html: string) => new DOMParser().parseFromString(html, 'text/html');

test('reads open issues', () => {
  expect(readIssues(parse(issuesFound))[0]).toMatchObject({
    id: { text: '1001 / 1', href: 'vorgang.asp?x=1' },
    rule: { text: '9026' },
    severity: 'Vorgang',
    report: { text: 'TOD' },
    earTag: 'DE 09 000 00001',
    date: '28.04.2026',
  });
  expect(readIssues(parse(noIssues))).toEqual([]);
});

test('reads reports, newest first, and recognizes late ones', () => {
  const list = readReports(parse(reports));
  expect(list).toHaveLength(6);
  expect(list[0]).toEqual({ kind: 'Abgänge', earTag: 'DE 09 000 00001', date: '14.01.2026', reported: '14.01.2026', delay: 1 });
  expect(list.filter(isLate).map(({ delay }) => delay)).toEqual([50, 61]);
});

test('several kinds of reports, some without a list', () => {
  const page = `<h3>Geburten am Betrieb 1 von x</h3>
    <table><tr><td>Ohrmarke Kalb</td><td>Geburtsdatum</td><td>Meld.Datum</td><td>Frist</td></tr>
    <tr><td>DE 09 000 00001</td><td>01.01.2026</td><td>02.01.2026</td><td>1</td></tr></table>
    <p><a name="FTXZ">Es gibt 1 Erfolgsmeldung:</a> 1 Geburtsmeldungen im Bereich</p>
    <h3>Zugänge am Betrieb 1 von x</h3><p><a name="FTXZ">Es gibt 1 Hinweis:</a> Keine Zugangsmeldungen gefunden</p>`;
  expect(readReports(parse(page)).map(({ kind }) => kind)).toEqual(['Geburten']);
  expect(() => readReports(parse('<h3>Zugänge am Betrieb 1</h3>'))).toThrow('list missing');
  expect(() => readReports(parse('<p>Wartung</p>'))).toThrow('no lists');
});

test('news are taken over as plain text with web links only', () => {
  const items = readNews(parse(news));
  expect(items).toHaveLength(2);
  expect(items[0]).toMatchObject({ date: '30.12.2025', links: [{ text: '/infoEUDR.html' }] });
  const [bad] = readNews(parse('<table class="news"><tr><td>1.</td><td>&lt;script&gt; <a href="javascript:alert(1)">x</a></td></tr></table>'));
  expect(bad).toEqual({ text: '<script> x', date: '', links: [] });
});
