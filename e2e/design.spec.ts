import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openPage } from './openPage';

test.beforeEach(({ page }) => openPage(page, '/HitCom/menue.asp', 'dist-e2e/samples.js'));

test('components pass the accessibility audit, also with an open dialog', async ({ page }) => {
  const audit = async () =>
    (await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze())
      .violations;
  expect(await audit()).toEqual([]);
  await page.getByRole('button', { name: 'Dialog öffnen' }).click();
  expect(await audit()).toEqual([]);
});

test('dialog traps focus, closes on Escape and returns focus', async ({ page }) => {
  const trigger = page.getByRole('button', { name: 'Dialog öffnen' });
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Tier entfernen?' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Schließen' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Entfernen' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toBeFocused();
});

test('choice works with arrow keys', async ({ page }) => {
  await page.getByRole('radio', { name: 'Heute' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: 'Gestern' })).toBeChecked();
});

test('error text is linked to the field', async ({ page }) => {
  await expect(page.getByRole('textbox', { name: 'Betriebsnummer' })).toHaveAccessibleDescription(
    '12 Ziffern Es fehlen noch Ziffern.',
  );
});

test('fonts load despite the CSP', async ({ page }) => {
  await expect
    .poll(() => page.evaluate(() => [...document.fonts].filter((s) => s.family.includes('HI ') && s.status === 'loaded').length))
    .toBe(3);
});

test('controls are at least 44 px high', async ({ page }) => {
  for (const element of await page.locator('#hi-tier-neu').getByRole('button').all()) {
    expect((await element.boundingBox())?.height).toBeGreaterThanOrEqual(44);
  }
});
