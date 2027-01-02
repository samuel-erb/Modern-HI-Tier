import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const FORM = `${MENU}<form action="bestreg.asp" method="POST"><input name="txtAnzeigeBnr12" value="09 000 000 0001">
  <input name="txtAnzeigeVon"><input name="txtAnzeigeBis"><input type="radio" name="radBRForm" value="5"><input type="radio" name="radBRComp" value="0">
  <input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const HERD = readFileSync('src/fixtures/v1/herd.html', 'utf8');
const ANIMAL = readFileSync('src/fixtures/v1/animal.html', 'utf8');
const CALVINGS = readFileSync('src/fixtures/v1/calvings-found.html', 'utf8');
const CODES: Record<string, object[]> = {
  RASSE: [{ CODE: 'XFF', CODETEXT: 'Kreuzung Fleischrind x Fleischrind' }, { CODE: 'BV', CODETEXT: 'Braunvieh' }],
  BHV1_EMI: [{ CODE: 'N', CODETEXT: 'negativ, ohne Impfung' }],
};

const open = (page: Page, hash = '#/tiere') =>
  openPage(page, `/HitCom/menue.asp${hash}`, 'dist/hi-tier.user.js', MENU, (request) => {
    const { pathname } = new URL(request.url());
    const codes = CODES[pathname.split('/Codes/')[1] ?? ''];
    if (codes) return { status: 200, contentType: 'application/json', body: JSON.stringify(codes) };
    if (pathname === '/HitCom/bestreg.asp') return { body: request.method() === 'POST' ? HERD : FORM };
    if (pathname === '/HitCom/einztier.asp') return { body: ANIMAL };
    if (pathname === '/HitCom/l_kalbun.asp') return { body: CALVINGS };
    return undefined;
  });

const rows = (page: Page) => page.locator('main tbody tr');

test('finds an animal, shows its life and keeps the filter on the way back', async ({ page }) => {
  await open(page);
  await expect(page.getByText(/Tiere im Bestand/)).toBeVisible();
  const total = await rows(page).count();
  await page.getByRole('radio', { name: 'Weiblich' }).check();
  await expect.poll(() => rows(page).count()).toBeLessThan(total);
  await page.getByRole('searchbox', { name: 'Tier suchen' }).fill('DE 09 000 00001');
  await expect(rows(page)).toHaveCount(1);
  await page.getByRole('link', { name: 'Ohrmarke DE 09 000 00 001' }).click();
  await expect(page.getByRole('heading', { name: 'Tier DE 09 000 00001' })).toBeFocused();
  await expect(page.getByText('Korrekte Ab- und Zugangsfolge.')).toBeVisible();
  await expect(page.getByRole('cell', { name: 'negativ, ohne Impfung' })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'DE 09 000 00021' })).toContainText('12.09.2023Kalbung09 000 000 0001DE 09 000 00021männlich, Braunvieh');
  await page.goBack();
  await expect(rows(page)).toHaveCount(1);
});

test('shows the age and the calvings', async ({ page }) => {
  await page.clock.setFixedTime('2026-12-31T12:00:00');
  await open(page);
  const cow = rows(page).filter({ has: page.getByRole('checkbox', { name: 'DE 09 000 00007 auswählen' }) });
  await expect(cow).toContainText('2 Jahre, 8 Monate');
  await expect(cow).toContainText('2zuletzt 20.04.2026');
  await cow.getByRole('link').click();
  const fact = (name: string) => page.locator('dt').filter({ hasText: name }).locator('+ dd');
  await expect(fact('Alter')).toHaveText('2 Jahre, 8 Monate');
  await expect(fact('Kälber')).toHaveText('2');
  await expect(fact('Letzte Kalbung')).toHaveText('20.04.2026vor 8 Monaten');
  await page.goBack();
  await page.getByRole('radio', { name: 'Männlich' }).check();
  await rows(page).getByRole('link').first().click();
  await expect(fact('Alter')).toBeVisible();
  await expect(fact('Kälber')).toHaveCount(0);
});

test('an address with the numeric notation finds the animal in the herd', async ({ page }) => {
  await open(page, '#/tiere/276000900000001');
  await expect(page.getByRole('link', { name: 'DE 09 000 00002' })).toBeVisible();
});

test('exports the visible animals', async ({ page }) => {
  await open(page);
  await page.getByRole('combobox', { name: 'Rasse' }).selectOption('BV');
  const count = await rows(page).count();
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Liste als CSV sichern' }).click()]);
  const lines = readFileSync(await file.path(), 'utf8').split('\r\n');
  expect(lines).toHaveLength(count + 1);
  expect(lines[1]).toContain('"Braunvieh"');
});

for (const width of [360, 1280]) {
  test(`list and animal are accessible at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await open(page);
    await expect(rows(page).first()).toBeVisible();
    for (const name of ['herd', 'animal']) {
      if (name === 'animal') {
        await page.locator('main tbody a').first().click();
        await expect(page.getByRole('heading', { name: 'Gesundheit', exact: true })).toBeVisible();
      }
      expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
      if (name === 'animal') {
        // The calves stand in the last column, so it must be visible without scrolling sideways.
        const calf = page.getByRole('region', { name: 'Lebenslauf' }).getByRole('link').first();
        expect((await calf.boundingBox())!.height).toBeGreaterThanOrEqual(44);
        expect(await page.getByRole('region', { name: 'Lebenslauf' }).evaluate((life) => life.scrollWidth <= life.clientWidth)).toBe(true);
      }
      await page.screenshot({ path: `dist-e2e/${name}-${width}.png` });
      const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
    }
  });
}
