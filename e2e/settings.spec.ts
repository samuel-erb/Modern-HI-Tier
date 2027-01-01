import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const FORM = `${MENU}<form action="bestreg.asp" method="POST"><input name="txtAnzeigeBnr12" value="09 000 000 0001">
  <input name="txtAnzeigeVon"><input name="txtAnzeigeBis"><input type="radio" name="radBRForm" value="5"><input type="radio" name="radBRComp" value="0">
  <input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const HERD = readFileSync('src/fixtures/v1/herd.html', 'utf8');
const BREEDS = [
  ['FL', 'Fleckvieh'],
  ['LIM', 'Limousin'],
  ['GAL', 'Galloway'],
  ['XFF', 'Kreuzung Fleischrind x Fleischrind'],
].map(([CODE, CODETEXT]) => ({ CODE, CODETEXT }));

const open = (page: Page, url: string, script: string) =>
  openPage(page, url, script, MENU, (request) => {
    const { pathname } = new URL(request.url());
    if (pathname.endsWith('/Codes/RASSE')) return { status: 200, contentType: 'application/json', body: JSON.stringify(BREEDS) };
    if (pathname === '/HitCom/bestreg.asp') return { body: request.method() === 'POST' ? HERD : FORM };
    return undefined;
  });

const openSettings = async (page: Page) => {
  await open(page, '/HitCom/menue.asp#/einstellungen', 'dist/hi-tier.user.js');
  return page.locator('main');
};
const ownBreeds = (page: Page) => page.locator('main .breeds').first().getByRole('listitem');

test('suggests the breeds of the herd, sets the default and keeps both after a reload', async ({ page }) => {
  const main = await openSettings(page);
  await main.getByRole('button', { name: 'Diese Rassen übernehmen' }).click();
  await expect(ownBreeds(page).first()).toContainText('Standard');
  await main.getByRole('searchbox', { name: 'Rasse hinzufügen' }).fill('gal');
  await main.getByRole('button', { name: 'Galloway hinzufügen' }).click();
  await main.getByRole('button', { name: 'Galloway als Standard' }).click();
  await expect(ownBreeds(page).first()).toContainText('Galloway');
  await page.reload();
  await expect(ownBreeds(page).first()).toContainText('Galloway');
  const count = await ownBreeds(page).count();
  await main.getByRole('button', { name: 'Galloway entfernen' }).click();
  await expect(ownBreeds(page)).toHaveCount(count - 1);
});

test('adding a breed from a form keeps the input and selects the breed', async ({ page }) => {
  await open(page, '/HitCom/menue.asp', 'dist-e2e/samples.js');
  await page.getByRole('textbox', { name: 'Ohrmarke Kalb' }).fill('DE 09 000 00417');
  await page.getByRole('button', { name: 'Rasse auswählen' }).click();
  await page.getByRole('searchbox', { name: 'Rasse hinzufügen' }).fill('FL');
  await page.getByRole('button', { name: 'Fleckvieh hinzufügen' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('radio', { name: 'Fleckvieh' })).toBeChecked();
  await expect(page.getByRole('textbox', { name: 'Ohrmarke Kalb' })).toHaveValue('DE 09 000 00417');

  await page.getByRole('button', { name: 'Weitere hinzufügen' }).click();
  await page.getByRole('searchbox', { name: 'Rasse hinzufügen' }).fill('Limousin');
  await page.getByRole('button', { name: 'Limousin hinzufügen' }).click();
  await expect(page.getByRole('radio', { name: 'Limousin' })).toBeChecked();
  await expect(page.getByRole('radio', { name: 'Fleckvieh' })).not.toBeChecked();
});

test('text size and large buttons apply and fit on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  const main = await openSettings(page);
  const button = main.getByRole('button', { name: 'Als Datei sichern' });
  const before = (await button.boundingBox())!.height;
  await main.getByRole('radio', { name: 'Sehr groß' }).check();
  await main.getByRole('checkbox', { name: 'Große Tasten für den Stall' }).check();
  await expect.poll(async () => (await button.boundingBox())!.height).toBeGreaterThan(before * 1.5);
  expect(await main.evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations).toEqual([]);
});

test('a backup restores the settings, other files change nothing', async ({ page }) => {
  const main = await openSettings(page);
  await main.getByRole('radio', { name: 'Groß', exact: true }).check();
  const [download] = await Promise.all([page.waitForEvent('download'), main.getByRole('button', { name: 'Als Datei sichern' }).click()]);
  const backup = readFileSync(await download.path());
  expect(backup.toString()).not.toContain('0900000');

  await main.getByRole('radio', { name: 'Normal' }).check();
  const input = main.locator('input[type=file]');
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{}') });
  await expect(main.getByText('Es wurde nichts geändert')).toBeVisible();
  await expect(main.getByRole('radio', { name: 'Normal' })).toBeChecked();
  await input.setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: backup });
  await expect(main.getByRole('radio', { name: 'Groß', exact: true })).toBeChecked();
});

test('dark colors stay readable everywhere and apply again after a reload', async ({ page }) => {
  const main = await openSettings(page);
  const background = () => page.getByRole('dialog', { name: 'HI-Tier', exact: true }).evaluate((element) => getComputedStyle(element).backgroundColor);
  const light = await background();
  await main.getByRole('radio', { name: 'Dunkel' }).check();
  await expect.poll(background).not.toBe(light);
  await page.reload();
  await expect(main.getByRole('radio', { name: 'Dunkel' })).toBeChecked();
  for (const area of ['einstellungen', 'heute', 'tiere', 'melden/geburt', 'gesundheit', 'betrieb', 'arzneimittel', 'hilfe']) {
    await page.evaluate((hash) => (location.hash = hash), `#/${area}`);
    await page.waitForTimeout(300);
    await page.screenshot({ path: `dist-e2e/dark-${area.replace('/', '-')}.png` });
    const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations).toEqual([]);
  }
});

test('follows the device and remembers the order of the herd', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await open(page, '/HitCom/menue.asp#/tiere', 'dist/hi-tier.user.js');
  const dialog = page.getByRole('dialog', { name: 'HI-Tier', exact: true });
  expect(await dialog.evaluate((element) => getComputedStyle(element).colorScheme)).toBe('dark');
  const order = page.getByRole('combobox', { name: 'Reihenfolge' });
  await order.selectOption({ label: 'Letzte Kalbung, neueste zuerst' });
  await page.reload();
  await expect(order).toHaveValue('calvedLast');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('columnheader', { name: 'Kalbungen' })).toBeVisible();
  await expect(page.getByRole('columnheader', { name: 'Geboren' })).toBeHidden();
  expect(await page.locator('main').evaluate((element) => element.scrollWidth <= element.clientWidth)).toBe(true);
  await page.screenshot({ path: 'dist-e2e/dark-phone-tiere.png' });
});
