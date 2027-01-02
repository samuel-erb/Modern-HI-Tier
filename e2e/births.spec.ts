import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const HERD_FORM = `${MENU}<form action="bestreg.asp" method="POST"><input name="txtAnzeigeBnr12" value="09 000 000 0001">
  <input name="txtAnzeigeVon"><input name="txtAnzeigeBis"><input type="radio" name="radBRForm" value="5"><input type="radio" name="radBRComp" value="0">
  <input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const HERD = readFileSync('src/fixtures/v1/herd.html', 'utf8');
const BREEDS = JSON.stringify([{ CODE: 'FL', CODETEXT: 'Fleckvieh' }, { CODE: 'XFF', CODETEXT: 'Kreuzung Fleischrind x Fleischrind' }]);
const FORM = `<form action="l_gebu.asp" method="POST"><input name="txtGebLom"><input type="hidden" name="txtKeyL"><input name="txtGebdat"><input name="txtMutterLom">
  <select name="cboRasse"><option value="">Rasse</option><option value="11">11 Fleckvieh</option></select>
  <input type="radio" name="radGeschlecht" value="2"><input type="radio" name="radGeschlecht" value="1"><input type="radio" name="radMehrling" value="0"><input type="radio" name="radMehrling" value="1">
  <input type="submit" name="cmdSubmit" value="Einfügen"></form>`;
const STORED = '<p><strong><a name="FTXZ">Es gibt <font>1 Erfolgsmeldung</font>:</a></strong><br><font>Geburtsmeldung erfolgreich in der Zentrale eingefügt!</font></p>';

/** Form of farms in a milk recording association */
const EXTENDED = FORM.replace(/<input type="radio" name="radMehrling".*$/m, `<input type="radio" name="radMehrladr" value="1">
  <select name="cboVerlauf"><option value=" ">Keine</option><option value="1">1 leicht (ohne Hilfe)</option></select>
  <select name="cboVerbleib"><option value=" ">Keine</option><option value="2">2 z.Mast im eigenen Betrieb</option></select><input type="radio" name="radEmbryo" value="1">`);

const STOCK_FORM = `${MENU}<form action="lomseriev.asp" method="POST"><input name="txtAnzeigeBnr12"><input type="submit" name="cmdSubmit" value="Daten anzeigen"></form>`;
const STOCK = `${MENU}<table><tr><td>DE 09 000 00020<br><a>Geburt 01.12.2026</a></td><td>DE 09 000 00021<br><a>neue Geburtsmeldung</a></td></tr></table>`;

async function open(page: Page, form = FORM, mother = '/DE0900000001') {
  const sent: URLSearchParams[] = [];
  await openPage(page, `/HitCom/menue.asp#/melden/geburt${mother}`, 'dist/hi-tier.user.js', MENU, (request) => {
    const { pathname } = new URL(request.url());
    const post = request.method() === 'POST';
    if (pathname.endsWith('/Codes/RASSE')) return { status: 200, contentType: 'application/json', body: BREEDS };
    if (pathname.endsWith('/bestreg.asp')) return { body: post ? HERD : HERD_FORM };
    if (pathname.endsWith('/lomseriev.asp')) return { body: post ? STOCK : STOCK_FORM };
    if (!pathname.endsWith('/l_gebu.asp')) return undefined;
    if (post) sent.push(new URLSearchParams(request.postDataBuffer()!.toString('latin1').replace('%FC', 'ue')));
    return { body: MENU + (post ? STORED : '') + form };
  });
  await expect(page.getByText('Bestand wird geladen')).toHaveCount(0);
  return sent;
}

test('reports a birth, with a breed added on the way', async ({ page }) => {
  const sent = await open(page);
  await expect(page.getByRole('combobox', { name: 'Ohrmarke der Mutter' })).toHaveValue('DE 09 000 00001');
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await expect(page.getByText('Wähle das Geschlecht.')).toBeVisible();
  await expect(page.getByText('Wähle, ob es ein Mehrling ist.')).toBeVisible();

  const calf = page.getByRole('combobox', { name: 'Ohrmarke des Kalbs' });
  await page.getByRole('button', { name: 'Nächste freie: DE 09 000 00021' }).click();
  await expect(calf).toHaveValue('DE 09 000 00021');
  await calf.fill('021');
  await page.getByRole('radio', { name: 'Weiblich' }).check();
  await page.getByRole('group', { name: 'Mehrling' }).getByRole('radio', { name: 'Nein' }).check();
  const hernia = page.getByRole('checkbox', { name: 'Nabelbruch' });
  expect((await hernia.boundingBox())!.width).toBeGreaterThan(20);
  await expect(hernia).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: 'Rasse auswählen' }).click();
  await page.getByRole('searchbox', { name: 'Rasse hinzufügen' }).fill('Fleckvieh');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Meine Rassen' })).toBeVisible();
  await page.getByRole('button', { name: 'Fleckvieh hinzufügen' }).click();
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await expect(page.getByRole('heading', { name: 'Geburt prüfen' })).toBeFocused();
  expect(sent).toEqual([]);

  await page.getByRole('button', { name: 'Geburt an HI-Tier senden' }).click();
  await expect(page.getByText('HI-Tier hat die Geburt bestätigt.')).toBeVisible();
  expect(sent).toHaveLength(1);
  expect(Object.fromEntries(sent[0]!)).toMatchObject({ txtGebLom: 'DE 09 000 00021', cboRasse: '11', radGeschlecht: '2', radMehrling: '0' });
  await expect(page.getByRole('link', { name: 'Zur Mutter' })).toHaveAttribute('href', '#/tiere/DE0900000001');
});

test('offers what the extended form asks for', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 1500 });
  const sent = await open(page, EXTENDED);
  await page.getByRole('combobox', { name: 'Ohrmarke des Kalbs' }).fill('0900000021');
  await page.getByRole('radio', { name: 'Weiblich' }).check();
  await page.getByRole('radio', { name: 'Einling' }).check();
  await page.getByRole('combobox', { name: 'Geburtsverlauf' }).selectOption('leicht (ohne Hilfe)');
  await expect(page.getByRole('checkbox', { name: 'Embryotransfer' })).toBeVisible();
  expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
  await page.screenshot({ path: 'dist-e2e/birth-extended.png' });
  expect(sent).toEqual([]);
});

for (const width of [360, 1280]) {
  test(`form is accessible at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1250 });
    await open(page);
    await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
    expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
    await page.screenshot({ path: `dist-e2e/birth-${width}.png` });
    const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
  });
}

test('picks the mother from all animals old enough to calve', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-31T12:00:00');
  await page.setViewportSize({ width: 360, height: 800 });
  await open(page, FORM, '');
  const trigger = page.getByRole('button', { name: 'Mutter aus dem Bestand wählen' });
  await trigger.click();
  const dialog = page.getByRole('dialog', { name: 'Mutter wählen' });
  const cows = dialog.getByRole('region', { name: 'Letzte Kalbung' }).getByRole('button');
  await expect(cows).toHaveText([/12\.02\.2026vor 10 Monaten/, /20\.04\.2026vor 8 Monaten/]);
  await expect(dialog.getByRole('region', { name: 'Noch keine Kalbung, ab 18 Monaten' }).getByRole('button').first()).toContainText('geboren');
  expect(await dialog.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.screenshot({ path: 'dist-e2e/mothers-360.png' });
  const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations).toEqual([]);
  await cows.nth(1).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('combobox', { name: 'Ohrmarke der Mutter' })).toHaveValue('DE 09 000 00007');
  await expect(trigger).toBeFocused();

  // The settings decide from which age animals without a calving are offered.
  await page.evaluate(() => (location.hash = '#/einstellungen'));
  await page.getByRole('combobox', { name: 'Mindestalter der Mutter' }).selectOption('24 Monate');
  await page.screenshot({ path: 'dist-e2e/mother-age-360.png' });
  await page.reload();
  await expect(page.getByRole('combobox', { name: 'Mindestalter der Mutter' })).toHaveValue('24');
  await page.evaluate(() => (location.hash = '#/melden/geburt'));
  await trigger.click();
  await expect(dialog.getByRole('region', { name: 'Noch keine Kalbung, ab 24 Monaten' }).getByRole('button')).toHaveText([/2 Jahre, 2 Monate/]);
  await expect(cows).toHaveCount(2);
});
