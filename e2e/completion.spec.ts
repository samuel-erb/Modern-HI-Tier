import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { devices, expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const HERD_FORM = `${MENU}<form action="bestreg.asp" method="POST"><input name="txtAnzeigeBnr12" value="09 000 000 0001">
  <input name="txtAnzeigeVon"><input name="txtAnzeigeBis"><input type="radio" name="radBRForm" value="5"><input type="radio" name="radBRComp" value="0">
  <input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const HERD = readFileSync('src/fixtures/v1/herd.html', 'utf8');
const STOCK_FORM = `${MENU}<form action="lomseriev.asp" method="POST"><input name="txtAnzeigeBnr12"><input type="submit" name="cmdSubmit" value="Daten anzeigen"></form>`;
const STOCK = `${MENU}<table><tr><td>DE 09 000 00020<br><a>Geburt 01.12.2026</a></td><td>DE 09 000 00021<br><a>neue Geburtsmeldung</a></td></tr></table>`;

async function open(page: Page, hash: string) {
  await openPage(page, `/HitCom/menue.asp${hash}`, 'dist/hi-tier.user.js', MENU, (request) => {
    const { pathname } = new URL(request.url());
    const post = request.method() === 'POST';
    if (pathname.endsWith('/bestreg.asp')) return { body: post ? HERD : HERD_FORM };
    if (pathname.endsWith('/lomseriev.asp')) return { body: post ? STOCK : STOCK_FORM };
    return undefined;
  });
  return page.getByRole('listbox', { name: 'Vorschläge' });
}

for (const [name, hash, label] of [
  ['a departure', '#/melden/abgang', 'Tier'],
  ['a death', '#/melden/tod', 'Ohrmarke des Tiers'],
  ['an export', '#/melden/export', 'Ohrmarke des Tiers'],
  ['a replacement', '#/melden/ohrmarke', 'Ohrmarke des Tiers'],
  ['the mother', '#/melden/geburt', 'Ohrmarke der Mutter'],
] as const) {
  test(`completes the ear tag for ${name}`, async ({ page }) => {
    const list = await open(page, hash);
    await page.getByRole('combobox', { name: label, exact: true }).fill('00005');
    await expect(list.getByRole('option')).toHaveText([/^DE 09 000 00005weiblich, geboren/]);
  });
}

test('works with the keyboard and steps aside', async ({ page }) => {
  const list = await open(page, '#/melden/tod');
  const input = page.getByRole('combobox', { name: 'Ohrmarke des Tiers' });
  await input.pressSequentially('0');
  const options = list.getByRole('option');
  await expect(options.nth(6)).toBeAttached();
  for (let press = 0; press < 7; press++) await input.press('ArrowDown');
  await expect(options.nth(6)).toHaveAttribute('aria-selected', 'true');
  await expect(options.nth(6)).toBeInViewport({ ratio: 1 });
  const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
  await page.screenshot({ path: 'dist-e2e/completion-desktop.png' });
  await input.press('Escape');
  await expect(list).toHaveCount(0);
  await expect(input).toHaveValue('0');
  await input.press('ArrowDown');
  await input.press('ArrowDown');
  const first = (await options.first().textContent())!.slice(3, 15);
  await input.press('Enter');
  await expect(input).toHaveValue(first);
  await expect(list).toHaveCount(0);

  await input.fill('0');
  await expect(list).toBeVisible();
  await input.press('Tab');
  await expect(list).toHaveCount(0);
});

test('a chosen animal joins the departure at once and is not offered again', async ({ page }) => {
  const list = await open(page, '#/melden/abgang');
  await page.getByRole('combobox', { name: 'Tier', exact: true }).fill('00005');
  await list.getByRole('option').click();
  await expect(page.getByRole('list', { name: 'Ausgewählte Tiere' }).getByRole('listitem')).toHaveCount(1);
  const more = page.getByRole('combobox', { name: 'Weiteres Tier' });
  await expect(more).toHaveValue('');
  await more.fill('00005');
  await expect(list).toHaveCount(0);
});

test('offers open ear tags for the calf', async ({ page }) => {
  const list = await open(page, '#/melden/geburt');
  await page.getByRole('combobox', { name: 'Ohrmarke des Kalbs' }).fill('2');
  await expect(list.getByRole('option')).toHaveText(['DE 09 000 00021']);
});

test('country and digits are entered separately, pasting brings both', async ({ page }) => {
  await open(page, '#/melden/zugang');
  const digits = page.getByRole('combobox', { name: 'Tier', exact: true });
  const country = page.getByRole('combobox', { name: 'Ländercode' });
  await expect(country).toHaveValue('DE');
  await expect(digits).toHaveAttribute('inputmode', 'numeric');
  await country.selectOption({ label: 'AT Österreich' });
  await digits.fill('123456789');
  await digits.press('Enter');
  const chosen = page.getByRole('list', { name: 'Ausgewählte Tiere' });
  await expect(chosen.getByRole('button')).toHaveAccessibleName(/^AT 1234/);
  const more = page.getByRole('combobox', { name: 'Weiteres Tier' });
  await expect(country).toHaveValue('DE');
  await country.selectOption('FR');
  await more.fill('276000900000417');
  await expect(country).toHaveValue('DE');
  await expect(more).toHaveValue('09 000 00417');
  await page.screenshot({ path: 'dist-e2e/country.png' });
});

test.describe('on a phone', () => {
  const { viewport, isMobile, hasTouch, deviceScaleFactor, userAgent } = devices['iPhone 14'];
  test.use({ viewport, isMobile, hasTouch, deviceScaleFactor, userAgent });

  test('the list scrolls by touch and a tap chooses', async ({ page }) => {
    const list = await open(page, '#/melden/tod');
    const input = page.getByRole('combobox', { name: 'Ohrmarke des Tiers' });
    await input.tap();
    await input.pressSequentially('0');
    await expect(list).toBeVisible();
    await page.screenshot({ path: 'dist-e2e/completion-phone.png' });
    const box = (await list.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width);
    for (const option of await list.getByRole('option').all()) expect((await option.boundingBox())!.height).toBeGreaterThanOrEqual(44);

    const touch = await page.context().newCDPSession(page);
    const [x, y] = [box.x + 100, box.y + box.height - 20];
    await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let moved = 15; moved <= 150; moved += 15) {
      await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y - moved }] });
      await page.waitForTimeout(16);
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect.poll(() => list.evaluate((element) => element.scrollTop)).toBeGreaterThan(50);
    await expect(input).toHaveValue('0');

    const last = list.getByRole('option').last();
    const tag = (await last.textContent())!.slice(3, 15);
    await last.tap();
    await expect(input).toHaveValue(tag);
    await expect(list).toHaveCount(0);
  });

  test('the list stays above the keyboard of an iPhone', async ({ page }) => {
    const tall = { width: 390, height: 750 };
    await page.setViewportSize(tall);
    const list = await open(page, '#/melden/geburt');
    const nav = page.getByRole('navigation', { name: 'Bereiche' });
    await expect(nav).toBeVisible();
    // A simulated phone has no keyboard, so the visible part is made smaller and moved like iOS does.
    const keyboard = (height: number, offsetTop: number) =>
      page.evaluate((values) => {
        for (const [name, value] of Object.entries(values)) Object.defineProperty(visualViewport, name, { configurable: true, value });
        visualViewport!.dispatchEvent(new Event('resize'));
      }, { height, offsetTop });
    const mother = page.getByRole('combobox', { name: 'Ohrmarke der Mutter' });
    await mother.tap();
    await keyboard(480, 270);
    await mother.pressSequentially('0');
    await expect(list).toBeVisible();
    await page.screenshot({ path: 'dist-e2e/completion-keyboard.png' });
    await expect(nav).toBeHidden();
    const box = (await list.boundingBox())!;
    expect((await mother.boundingBox())!.y).toBeGreaterThan(270);
    expect(box.height).toBeGreaterThan(200);
    expect(box.y + box.height).toBeLessThanOrEqual(750 - 99);

    await list.getByRole('option').first().tap();
    await expect(mother).toHaveValue(/^09 000/);
    await keyboard(tall.height, 0);
    await expect(nav).toBeVisible();
    expect((await page.getByRole('main').boundingBox())!.y).toBe(0);
  });
});
