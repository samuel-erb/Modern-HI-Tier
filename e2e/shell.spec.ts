import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { catalog } from '../src/catalog/catalog';
import { openPage } from './openPage';

const APP = 'dist/hi-tier.user.js';
const app = (page: Page) => page.getByRole('dialog', { name: 'HI-Tier', exact: true });

test('script runs on every HI-Tier server and of the public pages only on the home page', () => {
  const found = [...readFileSync(APP, 'utf8').matchAll(/^\/\/ @match\s+(\S+)$/gm)].map((match) => match[1]);
  expect(found).toHaveLength(13);
  expect(found.filter((match) => !/\/(HitCom|HitTest)\/\*$/.test(match!))).toEqual(['https://www.hi-tier.de/', 'https://www.hi-tier.de/?*', 'https://www.hi-tier.de/default.htm*']);
  for (const host of ['www', 'www1', 'www2', 'www3', 'www4']) expect(found).toContain(`https://${host}.hi-tier.de/HitCom/*`);
});

test('script is plain ASCII and still shows umlauts', async ({ page }) => {
  expect(readFileSync(APP, 'latin1')).not.toMatch(/[^\x00-\x7f]/);
  await openPage(page, '/HitCom/menue.asp', APP);
  await expect(page.getByRole('link', { name: 'Überschrittene Meldefristen' })).toBeVisible();
});

test('every catalog page is reachable from the full feature list', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp', APP);
  await page.getByRole('link', { name: 'Alle Funktionen' }).first().click();
  await expect(app(page).getByRole('heading', { level: 1 })).toHaveText('Alle Funktionen');
  const targets = await app(page)
    .locator('main a')
    .evaluateAll((links) => links.map((link) => decodeURI((link as HTMLAnchorElement).pathname)));
  const expected = catalog
    .filter((f) => f.id !== 'menus')
    .flatMap((f) => f.pages)
    .map((page) => decodeURI(new URL(encodeURI(page), 'https://www3.hi-tier.de/HitCom/').pathname));
  expect(expected.filter((page) => !targets.includes(page))).toEqual([]);
});

test('all areas pass the accessibility audit', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp', APP);
  for (const name of ['Tiere', 'Alle Funktionen', 'Hilfe', 'Heute']) {
    await page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
    await expect(app(page).getByRole('heading', { level: 1 })).toBeFocused();
    const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations).toEqual([]);
  }
});

test('original page stays unchanged but is inert behind the app', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp', APP);
  await expect(app(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(app(page)).toBeVisible();
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).not.toBe('alt');
  }
  expect(await page.locator('#original').getAttribute('style')).toBeNull();
  expect(await page.evaluate(() => document.body.getAttributeNames())).toEqual([]);
});

test('search opens by shortcut, finds legacy names and navigates', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp', APP);
  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.type('Bestandsregister');
  await expect(page.getByRole('dialog', { name: 'Suchen' }).getByRole('link').first()).toHaveText('Bestand');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/menue\.asp#\/tiere$/);
  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.type('Meldefristüberschreitung');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('https://www3.hi-tier.de/HitCom/meldung3n.asp');
  await page.getByRole('link', { name: 'Zur neuen Ansicht' }).click();
  await expect(page).toHaveURL(/menue\.asp#\/heute$/);
  await expect(app(page).getByRole('heading', { level: 1 })).toHaveText('Heute');
  await page.keyboard.press('ControlOrMeta+k');
  await page.keyboard.type('276000900000417');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#\/tiere\/DE0900000417$/);
});

test('Escape in the search closes only the search', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp', APP);
  await page.getByRole('button', { name: 'Suchen' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Suchen' })).toHaveCount(0);
  await expect(app(page)).toBeVisible();
});

test('classic view survives a reload and can be left', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp', APP);
  await page.getByRole('button', { name: 'Klassische Ansicht' }).click();
  await expect(page.locator('#original')).toBeVisible();
  await page.reload();
  await expect(app(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Zur neuen Ansicht' }).click();
  await expect(app(page)).toBeVisible();
});

test('script shows nothing on help pages without a session', async ({ page }) => {
  await openPage(page, '/HitCom/hilfe/faq.asp', APP, '<p>Hilfe</p>');
  await expect(page.locator('#hi-tier-neu')).toHaveText('');
});

test('test system is labelled and links stay inside it', async ({ page }) => {
  await openPage(page, '/HitTest/menue.asp', APP);
  const label = page.getByText('Testdatenbank').filter({ visible: true });
  await expect(label).toHaveCount(1);
  await page.setViewportSize({ width: 360, height: 740 });
  await expect(label).toHaveCount(1);
  await expect(page.getByRole('link', { name: 'Überschrittene Meldefristen', exact: true })).toHaveAttribute('href', /^\/HitTest\//);
});

test('everything fits the width of a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await openPage(page, '/HitCom/menue.asp#/alle', APP);
  await expect(page.getByRole('link', { name: 'Mehr', exact: true })).toHaveAttribute('aria-current', 'page');
  expect(await page.locator('main').evaluate((m) => m.scrollWidth <= m.clientWidth)).toBe(true);
  await page.getByRole('button', { name: 'Suchen' }).click();
  await expect(page.getByRole('searchbox')).toBeFocused();
});
