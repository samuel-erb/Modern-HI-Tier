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
