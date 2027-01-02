import { expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

const HOME = 'https://www.hi-tier.de/';
const LOGIN = '<a href="/">HI-Tier</a><form action="login.asp"><input name="txtLogonBnr12"><input name="txtLogonPasswort" type="password"></form>';
const PUBLIC = '<h1>Startseite</h1><a href="https://www4.hi-tier.de/HitCom/">Login Meldeprogramm V.1</a>';
const open = (page: Page) =>
  openPage(page, '/HitCom/login.asp', 'dist/hi-tier.user.js', LOGIN, (request) => (request.url().split('#')[0] === HOME ? { body: PUBLIC } : undefined));

test('the home page opens the sign-in and can still be read', async ({ page }) => {
  await open(page);
  await page.goto('about:blank');
  await page.goto(HOME);
  await expect(page).toHaveURL('https://www4.hi-tier.de/HitCom/login.asp');
  await expect(page.getByRole('heading', { name: 'Bei HI-Tier anmelden' })).toBeVisible();
  await page.screenshot({ path: 'dist-e2e/sign-in-home.png' });

  await page.getByRole('link', { name: 'Startseite von HI-Tier' }).click();
  await expect(page.getByRole('heading', { name: 'Startseite' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Startseite' })).toBeVisible();
  await page.getByRole('link', { name: 'Anmelden', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Bei HI-Tier anmelden' })).toBeVisible();

  // Any other way leads to the sign-in, also a link within HI-Tier.
  await page.evaluate((url) => location.assign(url), HOME);
  await expect(page).toHaveURL('https://www4.hi-tier.de/HitCom/login.asp');
});

test('shows its own icon only while the app is open', async ({ page }) => {
  const blocked: string[] = [];
  page.on('console', (message) => message.type() === 'error' && blocked.push(message.text()));
  await openPage(page, '/HitCom/menue.asp#/hilfe', 'dist/hi-tier.user.js', '<a href="logoff.asp">Abmelden</a>');
  const icons = page.locator('head link[rel=icon][href^="data:"], head link[rel=apple-touch-icon][href^="data:image/png"]');
  await expect(icons).toHaveCount(5);
  const logo = page.getByRole('navigation', { name: 'Bereiche' }).locator('strong img');
  expect(await logo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  await page.screenshot({ path: 'dist-e2e/logo.png' });
  await page.getByRole('button', { name: 'Klassische Ansicht' }).first().click();
  await expect(icons).toHaveCount(0);
  expect(blocked.filter((text) => text.includes('Content Security Policy'))).toEqual([]);
});
