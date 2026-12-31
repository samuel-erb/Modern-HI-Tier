import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const HERD = `${MENU}<input name="txtAnzeigeBnr12" value="09 000 000 0001">`;
const read = (name: string) => readFileSync(`src/fixtures/v1/${name}.html`, 'utf8');
const PAGES: Record<string, string> = {
  'bestreg.asp': HERD,
  'vorglist.asp': read('issues-found'),
  'meldung.asp': read('reports'),
  'neuigkeiten.asp': read('news'),
};

async function open(page: Page) {
  const sent: URLSearchParams[] = [];
  await openPage(page, '/HitCom/menue.asp', 'dist/hi-tier.user.js', MENU, (request) => {
    const name = new URL(request.url()).pathname.split('/').pop()!;
    if (name === 'meldung.asp' && request.method() === 'POST') sent.push(new URLSearchParams(request.postData() ?? ''));
    return PAGES[name] ? { body: PAGES[name] } : undefined;
  });
  return sent;
}

test('shows issues, reports and news, and never stores the search at HI-Tier', async ({ page }) => {
  const sent = await open(page);
  await expect(page.getByRole('heading', { name: 'Offene Vorgänge (2)' })).toBeVisible();
  // One link stays in the reporting program, the other one leaves it and is not offered.
  await expect(page.getByRole('link', { name: 'Bearbeiten' })).toHaveCount(1);
  await expect(page.getByText('6 Meldungen, davon 2 nach mehr als sieben Tagen')).toBeVisible();
  await expect(page.getByText('Abgang am 27.12.2025')).toBeVisible();
  await page.getByRole('button', { name: '1 weitere zeigen' }).click();
  await page.getByRole('checkbox', { name: 'Nur verspätete zeigen' }).check();
  await expect(page.getByText(/nach \d+ Tagen/)).toHaveCount(2);
  await expect(page.getByRole('link', { name: '/infoEUDR.html (neuer Tab)' })).toBeVisible();
  await page.getByRole('radio', { name: '12 Monate' }).check();
  await expect.poll(() => sent.length).toBe(2);
  for (const form of sent) {
    expect(form.has('chkSaveSess000')).toBe(false);
    expect(form.get('cmdSubmit')).toBe('Anzeigen');
  }
});

for (const width of [360, 1280]) {
  test(`is accessible at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1400 });
    await open(page);
    await expect(page.getByText(/entwaldungsfreie/)).toBeVisible();
    expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
    await page.screenshot({ path: `dist-e2e/today-${width}.png` });
    const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
  });
}
