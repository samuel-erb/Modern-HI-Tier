import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { oeffne } from './hitier';

test.beforeEach(({ page }) => oeffne(page, '/HitCom/menue.asp', 'dist-e2e/muster.js'));

test('Bausteine bestehen die Prüfung auf Barrierefreiheit, auch mit offenem Dialog', async ({ page }) => {
  const pruefe = async () =>
    (await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze())
      .violations;
  expect(await pruefe()).toEqual([]);
  await page.getByRole('button', { name: 'Dialog öffnen' }).click();
  expect(await pruefe()).toEqual([]);
});

test('Dialog fängt den Fokus, schließt mit Escape und springt zurück', async ({ page }) => {
  const ausloeser = page.getByRole('button', { name: 'Dialog öffnen' });
  await ausloeser.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Tier entfernen?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Schließen' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Entfernen' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(ausloeser).toBeFocused();
});

test('Auswahl ist mit Pfeiltasten bedienbar', async ({ page }) => {
  await page.getByRole('radio', { name: 'Heute' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Gestern' })).toBeChecked();
});

test('Fehlertext ist mit dem Feld verbunden', async ({ page }) => {
  await expect(page.getByRole('textbox', { name: 'Betriebsnummer' })).toHaveAccessibleDescription(
    '12 Ziffern Es fehlen noch Ziffern.',
  );
});

test('Schriften laden trotz der Sicherheitsregeln', async ({ page }) => {
  await expect
    .poll(() => page.evaluate(() => [...document.fonts].filter((s) => s.family.includes('HI ') && s.status === 'loaded').length))
    .toBe(3);
});

test('Bedienelemente sind mindestens 44 px hoch', async ({ page }) => {
  for (const element of await page.locator('#hi-tier-neu').getByRole('button').all()) {
    expect((await element.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
});
