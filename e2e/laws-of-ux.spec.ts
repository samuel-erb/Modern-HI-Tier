import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { openPage } from './openPage';

const SCRIPT = 'dist/hi-tier.user.js';
const MENU = '<a href="logoff.asp">Abmelden</a>';

test.beforeEach(({ page }) => page.setViewportSize({ width: 390, height: 760 }));

test('every new view is two taps away on a phone', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp#/heute', SCRIPT, MENU);
  for (const area of ['Arzneimittel', 'Gesundheit', 'Betrieb', 'Einstellungen', 'Hilfe', 'Alle Funktionen']) {
    await page.getByRole('link', { name: 'Mehr', exact: true }).click();
    if (area === 'Arzneimittel') await page.screenshot({ path: 'dist-e2e/more-390.png' });
    await page.getByRole('main').getByRole('link', { name: area, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: area })).toBeVisible();
  }
});

test('the search offers the new forms first', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp#/heute', SCRIPT, MENU);
  await page.getByRole('button', { name: 'Suchen' }).click();
  const first = page.locator('.dialog .features a').first();
  for (const [query, href] of Object.entries({
    Geburt: '#/melden/geburt',
    Zugang: '#/melden/zugang',
    verkauft: '#/melden/abgang',
    Tod: '#/melden/tod',
    Export: '#/melden/export',
    nachbestellen: '#/melden/ohrmarke',
    Rassen: '#/einstellungen',
    Schriftgröße: '#/einstellungen',
  })) {
    await page.getByRole('searchbox').fill(query);
    await expect(first).toHaveAttribute('href', href);
  }
});

test('input survives leaving a form until it is sent or dropped', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp#/melden/geburt', SCRIPT, MENU);
  const mother = page.getByLabel('Ohrmarke der Mutter');
  await mother.fill('DE 09 000 00001');
  await page.getByRole('link', { name: 'Tiere', exact: true }).click();
  await expect(mother).toHaveCount(0);
  await page.goBack();
  await expect(page.getByText('Deine Eingaben von vorhin sind noch da.')).toBeVisible();
  await expect(mother).toHaveValue('DE 09 000 00001');
  await page.getByRole('button', { name: 'Neu beginnen' }).click();
  await expect(mother).toHaveValue('');
});

test('the first mistake comes into view', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp#/melden/geburt', SCRIPT, MENU);
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await expect(page.getByLabel('Ohrmarke des Kalbs')).toBeFocused();
  await expect(page.getByLabel('Ohrmarke des Kalbs')).toBeInViewport();
  await page.getByLabel('Ohrmarke des Kalbs').fill('DE 09 000 00021');
  await page.getByLabel('Ohrmarke der Mutter').fill('DE 09 000 00001');
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await expect(page.getByRole('radio', { name: 'Weiblich' })).toBeFocused();
  await expect(page.getByText('Wähle das Geschlecht.')).toBeInViewport();
});

test('loading is hard to miss', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp', SCRIPT, MENU);
  await page.route('**/bestreg_ges.asp*', () => undefined);
  await page.goto('https://www3.hi-tier.de/HitCom/menue.asp#/gesundheit');
  await expect(page.getByText('Ergebnisse werden geladen …')).toBeVisible();
  await expect(page.locator('.placeholder').first()).toBeVisible();
  await page.screenshot({ path: 'dist-e2e/loading-390.png' });
});

test('an area does not list again what it already shows', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp#/gesundheit', SCRIPT, MENU);
  const main = page.getByRole('main');
  await expect(main.getByRole('link', { name: 'Untersuchungsergebnisse' })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Status des Betriebs' })).toHaveCount(0);
  await page.goto('https://www3.hi-tier.de/HitCom/menue.asp#/melden');
  await expect(main.getByRole('link', { name: 'Geburt', exact: true })).toHaveCount(1);
  await main.getByRole('link', { name: 'Alle Seiten der klassischen Ansicht' }).click();
  await expect(main.getByRole('link', { name: 'Status des Betriebs' })).toHaveCount(1);
});

test('the search finds an animal by its last digits', async ({ page }) => {
  const herd = readFileSync('src/fixtures/v1/herd.html', 'utf8');
  let queries = 0;
  const form = `${MENU}<form action="bestreg.asp" method="POST"><input type="text" name="txtAnzeigeBnr12" value="09 000 000 0001"><input type="text" name="txtAnzeigeVon"><input type="text" name="txtAnzeigeBis">
    <input type="radio" name="radBRForm" value="5"><input type="radio" name="radBRComp" value="0"><input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
  await openPage(page, '/HitCom/menue.asp#/heute', SCRIPT, `${MENU}Betrieb 09 000 000 0001`, (request) => {
    if (!new URL(request.url()).pathname.endsWith('/bestreg.asp')) return undefined;
    if (!request.postData()) return { body: form };
    queries += 1;
    return { body: herd };
  });
  await page.getByRole('button', { name: 'Suchen' }).click();
  await page.getByRole('searchbox').fill('00003');
  await expect(page.locator('.dialog .features a').first()).toHaveText('Tier DE 09 000 00003');
  await page.locator('.dialog .features a').first().click();
  await expect(page.getByRole('heading', { name: 'Tier DE 09 000 00003' })).toBeVisible();
  // The herd is kept, so the list needs no further query.
  await page.getByRole('link', { name: 'Zurück zum Bestand' }).click();
  await expect(page.getByText('Tiere im Bestand')).toBeVisible();
  await expect(page.locator('tbody a').first()).toBeInViewport();
  await page.screenshot({ path: 'dist-e2e/herd-390.png' });
  expect(queries).toBe(1);
});
