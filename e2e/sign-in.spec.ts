import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

const APP = 'dist/hi-tier.user.js';
const PIN = 'Test$1234';

const notice = (text: string) => `<p><strong><a name="FTXZ">Es gibt <font>1 Fehler</font>,</a></strong><br><font>${text}</font></p>`;
const form = (message = '') => `<form action="login.asp" method="POST" id="loginForm">
  <input name="txtLogonBnr12"><input name="txtLogonPasswort" type="password">
  <select name="cboLogonUsrTout"><option selected>20</option><option>30</option><option>60</option></select>${message}
  <input name="cmdSubmit" type="submit" value="Anmelden"><input name="cmdSubmit" type="submit" value="Abmelden">
  <input name="txtIDcatcher" value="x" type="hidden"></form>`;
const MENU = '<a href="logoff.asp?x=1">Abmelden</a>';

/** Plays HI-Tier and records what the app sends. */
async function openSignIn(page: Page, { rest = true } = {}) {
  const sent: { method: string; path: string; body: string | null; headers: Record<string, string> }[] = [];
  await openPage(page, '/HitTest/login.asp', APP, form(), (request) => {
    const { pathname } = new URL(request.url());
    sent.push({ method: request.method(), path: pathname, body: request.postData(), headers: request.headers() });
    if (pathname.startsWith('/HitTest3/')) {
      const body = rest ? { cache_secret: 'rest-secret' } : [{ text: 'Störung', schwere: 4, plausi: 1 }];
      return { status: rest ? 200 : 400, contentType: 'application/json', body: JSON.stringify(body) };
    }
    if (pathname === '/HitTest/login.asp' && request.method() === 'POST') {
      return { body: request.postData()?.includes('Test%241234') ? MENU : form(notice('PIN ist falsch.')) };
    }
    return pathname === '/HitTest/menue.asp' ? { body: MENU } : undefined;
  });
  return sent;
}

const app = (page: Page) => page.locator('#hi-tier-neu');

const fill = async (page: Page, farm: string, pin: string) => {
  await page.getByRole('textbox', { name: 'Betriebsnummer' }).fill(farm);
  await page.getByLabel('PIN', { exact: true }).fill(pin);
  await app(page).getByRole('button', { name: 'Anmelden', exact: true }).click();
};
const heading = (page: Page) => page.getByRole('heading', { name: 'Heute', exact: true });
const storage = (page: Page) => page.evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }, document.cookie]));

test('signs in, keeps no PIN and signs out again', async ({ page }) => {
  const sent = await openSignIn(page);
  await fill(page, '09 000 000 0001', PIN);
  await expect(heading(page)).toBeVisible();

  const posts = sent.filter(({ method }) => method === 'POST');
  expect(posts.map(({ body }) => body)).toEqual([
    'txtLogonBnr12=276090000000001&txtLogonPasswort=Test%241234&cboLogonUsrTout=20&txtIDcatcher=x&cmdSubmit=Anmelden',
  ]);
  expect(sent.map(({ path }) => path).join()).not.toContain('1234');
  expect(await storage(page)).not.toContain('1234');
  expect(await storage(page)).toContain('rest-secret');

  await app(page).getByRole('button', { name: 'Abmelden' }).first().click();
  await expect(page).toHaveURL(/logoff\.asp\?x=1$/);
  expect(sent.find(({ method }) => method === 'DELETE')?.headers['hit-secret']).toBe('rest-secret');
  expect(await storage(page)).not.toContain('rest-secret');
});

test('a wrong PIN is sent once, explained and cleared', async ({ page }) => {
  const sent = await openSignIn(page);
  await fill(page, '09 000 000 0001', 'wrong');
  await expect(page.getByRole('alert')).toHaveText('PIN ist falsch.');
  await expect(page.getByLabel('PIN', { exact: true })).toHaveValue('');
  await expect(page.getByLabel('PIN', { exact: true })).toBeFocused();
  await expect(page.getByRole('textbox', { name: 'Betriebsnummer' })).toHaveValue('09 000 000 0001');
  expect(sent.filter(({ method, path }) => method === 'POST' || path.startsWith('/HitTest3/'))).toHaveLength(1);
});

test('an invalid farm number is not sent', async ({ page }) => {
  const sent = await openSignIn(page);
  await fill(page, '09 000', PIN);
  await expect(page.getByRole('alert')).toContainText('12 Ziffern');
  expect(sent.some(({ method }) => method === 'POST')).toBe(false);
});

test('signs in sub users with their own timeout, also if REST fails', async ({ page }) => {
  const sent = await openSignIn(page, { rest: false });
  await page.getByRole('button', { name: 'Als Mitbenutzer' }).click();
  await page.getByRole('textbox', { name: 'Mitbenutzer' }).fill('7');
  await page.getByText('Automatisch abmelden nach').click();
  await page.getByRole('radio', { name: '60 Minuten' }).check();
  await fill(page, '276 09 000 000 0001', PIN);
  await expect(heading(page)).toBeVisible();
  expect(sent.find(({ method }) => method === 'POST')?.body).toContain('txtLogonBnr12=276090000000001%2F7&');
  expect(sent.find(({ method }) => method === 'POST')?.body).toContain('cboLogonUsrTout=60');
});

test('warns before the session expires', async ({ page }) => {
  await page.clock.install();
  const sent = await openSignIn(page);
  await fill(page, '09 000 000 0001', PIN);
  await expect(heading(page)).toBeVisible();
  // Every answer from HI-Tier restarts the countdown, so the last one has to be in.
  await page.waitForLoadState('networkidle');
  await page.clock.runFor(17 * 60_000);
  await expect(page.getByRole('dialog', { name: 'Bist du noch da?' })).toHaveCount(0);
  await page.clock.runFor(70_000);
  await expect(page.getByRole('dialog', { name: 'Bist du noch da?' })).toBeVisible();

  const before = sent.length;
  await page.getByRole('button', { name: 'Angemeldet bleiben' }).click();
  await expect(page.getByRole('dialog', { name: 'Bist du noch da?' })).toHaveCount(0);
  expect(sent.slice(before).map(({ path }) => path)).toEqual(['/HitTest/menue.asp']);

  await page.clock.runFor(21 * 60_000);
  await expect(page.getByRole('dialog', { name: 'Sitzung abgelaufen' })).toBeVisible();
  await page.getByRole('link', { name: 'Neu anmelden' }).click();
  await expect(page.getByRole('heading', { name: 'Bei HI-Tier anmelden' })).toBeVisible();
});

test('sign-in is accessible and leaves the original form unchanged', async ({ page }) => {
  await openSignIn(page);
  await expect(page.getByRole('link', { name: 'PIN vergessen' })).toHaveAttribute('href', '/HitTest/pinlost.asp');
  const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations).toEqual([]);
  await page.setViewportSize({ width: 360, height: 740 });
  expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
  await page.getByRole('button', { name: 'Klassische Ansicht öffnen' }).click();
  await expect(page.locator('#loginForm')).toBeVisible();
  await page.getByRole('button', { name: 'Zur neuen Ansicht' }).click();
  await expect(page.getByRole('heading', { name: 'Bei HI-Tier anmelden' })).toBeVisible();
});
