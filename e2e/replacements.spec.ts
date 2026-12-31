import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const HERD_FORM = `${MENU}<form action="bestreg.asp" method="POST"><input name="txtAnzeigeBnr12" value="09 000 000 0001">
  <input name="txtAnzeigeVon"><input name="txtAnzeigeBis"><input type="radio" name="radBRForm" value="5"><input type="radio" name="radBRComp" value="0">
  <input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const HERD = readFileSync('src/fixtures/v1/herd.html', 'utf8');
const FORM = `${MENU}<form action="l_nachb.asp" method="POST"><input name="txtNachbLom"><input type="hidden" name="txtKeyL">
  <input type="radio" name="radBestzahl" value="1"><input type="radio" name="radBestzahl" value="2">
  <select name="cboBestgrnd"><option value="0">&lt;Grund&gt;</option><option value="1">Verlust</option></select>
  <select name="cboLomArtKe"><option value="">&lt;Art&gt;</option><option value="0">konventionelle Ohrmarke (mit Barcode, ohne Chip)</option></select>
  <input type="submit" name="cmdSubmit" value="Einfügen"></form>`;
const STORED = `${MENU}<p><strong><a name="FTXZ">Es gibt <font>1 Erfolgsmeldung</font>:</a></strong><br><font>Nachprägung erfolgreich in der Zentrale gespeichert!</font></p>`;

test('orders a lost ear tag again', async ({ page }) => {
  const sent: URLSearchParams[] = [];
  await page.setViewportSize({ width: 360, height: 900 });
  await openPage(page, '/HitCom/menue.asp#/melden/ohrmarke/DE0900000001', 'dist/hi-tier.user.js', MENU, (request) => {
    const { pathname } = new URL(request.url());
    const post = request.method() === 'POST';
    if (pathname.endsWith('/bestreg.asp')) return { body: post ? HERD : HERD_FORM };
    if (!pathname.endsWith('/l_nachb.asp')) return undefined;
    if (post) sent.push(new URLSearchParams(request.postDataBuffer()!.toString('latin1').replace('%FC', 'ue')));
    return { body: post ? STORED : FORM };
  });
  await expect(page.getByRole('textbox', { name: 'Ohrmarke des Tiers' })).toHaveValue('DE 09 000 00001');
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await expect(page.getByText('Wähle einen Grund.')).toBeVisible();
  expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
  await page.screenshot({ path: 'dist-e2e/replacement.png' });
  const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);

  await page.getByRole('radio', { name: 'Eine Ohrmarke' }).check();
  await page.getByRole('combobox', { name: 'Grund' }).selectOption('Verlust');
  await page.getByRole('combobox', { name: 'Art der Ohrmarke' }).selectOption({ index: 1 });
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await expect(page.getByRole('heading', { name: 'Bestellung prüfen' })).toBeFocused();
  expect(sent).toEqual([]);
  await page.getByRole('button', { name: 'Bestellung an HI-Tier senden' }).click();
  await expect(page.getByText('Geschafft. HI-Tier hat die Bestellung bestätigt.')).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(Object.fromEntries(sent[0]!)).toMatchObject({ radBestzahl: '1', cboBestgrnd: '1', cboLomArtKe: '0' });
});
