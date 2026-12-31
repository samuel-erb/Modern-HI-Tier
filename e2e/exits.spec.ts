import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const HERD_FORM = `${MENU}<form action="bestreg.asp" method="POST"><input name="txtAnzeigeBnr12" value="09 000 000 0001">
  <input name="txtAnzeigeVon"><input name="txtAnzeigeBis"><input type="radio" name="radBRForm" value="0"><input type="radio" name="radBRComp" value="0">
  <input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const HERD = readFileSync('src/fixtures/v1/herd.html', 'utf8');
const DEATH = `${MENU}<form action="l_tod.asp" method="POST"><input name="txtTodLom"><input type="hidden" name="txtKeyL"><input name="txtTodDat">
  <table><tr><td><input type="radio" name="radTodesart" value="1"></td><td>Verendung</td><td><input type="radio" name="radTodesart" value="15"></td>
  <td>Verbleib geklärt, TBA-Meldung nicht notwendig</td></tr></table><input type="submit" name="cmdSubmit" value="Einfügen"></form>`;
const EXPORT = `${MENU}<form action="l_export.asp" method="POST"><input name="txtExpLom"><input type="hidden" name="txtKeyL"><input name="txtExpdat">
  <select name="cboExpLand"><option value="000">&lt;Zielland&gt;</option><option value="040">040 Österreich(AT)</option></select>
  <input type="submit" name="cmdSubmit" value="Einfügen"></form>`;
const STORED = `${MENU}<p><strong><a name="FTXZ">Es gibt <font>1 Erfolgsmeldung</font>:</a></strong><br><font>Meldung erfolgreich in der Zentrale gespeichert!</font></p>`;

async function open(page: Page, path: string) {
  const sent: URLSearchParams[] = [];
  await page.setViewportSize({ width: 360, height: 800 });
  await openPage(page, `/HitCom/menue.asp#/melden/${path}`, 'dist/hi-tier.user.js', MENU, (request) => {
    const { pathname } = new URL(request.url());
    const post = request.method() === 'POST';
    if (pathname.endsWith('/bestreg.asp')) return { body: post ? HERD : HERD_FORM };
    const form = pathname.endsWith('/l_tod.asp') ? DEATH : pathname.endsWith('/l_export.asp') ? EXPORT : undefined;
    if (!form) return undefined;
    if (post) sent.push(new URLSearchParams(request.postDataBuffer()!.toString('latin1').replace('%FC', 'ue')));
    return { body: post ? STORED : form };
  });
  return sent;
}

test('reports a death', async ({ page }) => {
  const sent = await open(page, 'tod/DE0900000001');
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await expect(page.getByText('Wähle, was passiert ist.')).toBeVisible();
  expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
  await page.screenshot({ path: 'dist-e2e/death.png' });
  const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);

  await page.getByRole('combobox', { name: 'Was ist passiert?' }).selectOption('Verendung');
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await expect(page.getByRole('heading', { name: 'Tod oder Verlust prüfen' })).toBeFocused();
  expect(sent).toEqual([]);
  await page.getByRole('button', { name: 'Meldung an HI-Tier senden' }).click();
  await expect(page.getByText('Geschafft. HI-Tier hat die Meldung bestätigt.')).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(Object.fromEntries(sent[0]!)).toMatchObject({ txtTodLom: 'DE 09 000 00001', radTodesart: '1' });
});

test('reports an export', async ({ page }) => {
  const sent = await open(page, 'export');
  await page.getByRole('textbox', { name: 'Ohrmarke des Tiers' }).fill('0900000001');
  await page.getByRole('combobox', { name: 'Zielland' }).selectOption('Österreich (AT)');
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await page.getByRole('button', { name: 'Meldung an HI-Tier senden' }).click();
  await expect(page.getByText('Geschafft.')).toBeVisible();
  expect(Object.fromEntries(sent[0]!)).toMatchObject({ txtExpLom: 'DE 09 000 00001', cboExpLand: '040' });
});
