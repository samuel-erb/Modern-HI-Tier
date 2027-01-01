import { devices, expect, test } from '@playwright/test';
import { openPage } from './openPage';

// Unlike a narrow window, a phone pretends to be 980 px wide unless the page says otherwise.
const { viewport, isMobile, hasTouch, deviceScaleFactor, userAgent } = devices['iPhone 14'];
test.use({ viewport, isMobile, hasTouch, deviceScaleFactor, userAgent });

const MENU = '<a href="logoff.asp">Abmelden</a>';
const LOGIN = '<form action="login.asp"><input name="txtLogonBnr12"><input name="txtLogonPasswort" type="password"><select name="cboLogonUsrTout"><option selected>20</option></select><input name="cmdSubmit" type="submit" value="Anmelden"></form>';
const width = () => innerWidth;

for (const area of ['heute', 'tiere', 'melden', 'melden/geburt', 'arzneimittel', 'gesundheit', 'betrieb', 'einstellungen', 'mehr', 'alle']) {
  test(`uses the width of the phone in ${area}`, async ({ page }) => {
    await openPage(page, `/HitCom/menue.asp#/${area}`, 'dist/hi-tier.user.js', MENU);
    await expect(page.getByRole('link', { name: 'Mehr', exact: true })).toBeInViewport();
    expect(await page.evaluate(width)).toBe(viewport.width);
    expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
    await page.screenshot({ path: `dist-e2e/phone-${area.replace('/', '-')}.png` });
  });
}

test('signs in at the width of the phone', async ({ page }) => {
  await openPage(page, '/HitCom/login.asp', 'dist/hi-tier.user.js', LOGIN);
  await expect(page.getByRole('heading').first()).toBeInViewport();
  expect(await page.evaluate(width)).toBe(viewport.width);
  await page.screenshot({ path: 'dist-e2e/phone-login.png' });
});

test('leaves the width of the classic view alone and offers a button large enough to tap', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp#/heute', 'dist/hi-tier.user.js', MENU);
  await page.getByRole('button', { name: 'Klassische Ansicht' }).click();
  await expect(page.locator('meta[name=viewport]')).toHaveCount(0);
  await expect.poll(() => page.evaluate(width)).toBe(980);
  const button = page.getByRole('button', { name: 'Zur neuen Ansicht' });
  const size = () => button.evaluate((element) => (element.getBoundingClientRect().height * screen.width) / innerWidth);
  await expect.poll(size).toBeGreaterThanOrEqual(44);
  await page.screenshot({ path: 'dist-e2e/phone-classic.png' });
  await button.click();
  await expect.poll(() => page.evaluate(width)).toBe(viewport.width);
});
