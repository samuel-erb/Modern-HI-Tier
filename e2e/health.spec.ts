import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const REGISTER = readFileSync('src/fixtures/v1/herd-health.html', 'utf8');
const STATUS = readFileSync('src/fixtures/v1/farm-status.html', 'utf8');
const boxes = (name: string, numbers: number[]) => numbers.map((i) => `<input type="checkbox" name="${name}${i}" value="1" checked>`).join('');
const REGISTER_FORM = `${MENU}<form action="bestreg_ges.asp?M=GES" method="POST"><input type="text" name="txtAnzeigeBnr12" value="09 000 000 0001">
  <input type="text" name="txtBRGSDatVB"><input type="text" name="txtSpezStatus" value="alt"><input type="radio" name="radBRGSForm" value="0"><input type="radio" name="radBRComp" value="0">
  ${boxes('chkTseuche', [1, 2, 5, 6, 10])}${boxes('chkStatus', [1, 2, 3, 4])}<input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const STATUS_FORM = `${MENU}<form action="xxxbsta.asp?M=GES" method="POST"><input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;

for (const width of [360, 1280]) {
  test(`shows the health of the herd at ${width} px`, async ({ page }) => {
    const sent: string[] = [];
    await page.setViewportSize({ width, height: 1400 });
    await openPage(page, '/HitCom/menue.asp#/gesundheit', 'dist/hi-tier.user.js', MENU, (request) => {
      const { pathname } = new URL(request.url());
      const body = new URLSearchParams(request.postDataBuffer()?.toString('latin1') ?? '');
      if (pathname.endsWith('/Codes/BVD_ERG')) {
        return { contentType: 'application/json', body: JSON.stringify([{ CODE: 'N10', CODETEXT: 'BVD-unverdächtig, selbst untersucht' }]) };
      }
      if (pathname.endsWith('/xxxbsta.asp')) return { body: body.has('cmdSubmit') ? STATUS : STATUS_FORM };
      if (!pathname.endsWith('/bestreg_ges.asp')) return undefined;
      if (!body.has('cmdSubmit')) return { body: REGISTER_FORM };
      sent.push([...body.keys()].filter((key) => key.startsWith('chk')).join());
      expect(body.get('txtSpezStatus')).toBe('');
      return { body: body.has('chkStatus1') ? REGISTER.replace('davon 639 Tiere', 'davon 0 Tiere') : REGISTER };
    });

    await expect(page.getByText('Kein Tier mit positivem oder unklarem Ergebnis für BVD.')).toBeVisible();
    await expect(page.getByText('Das muss dein Veterinäramt erst freischalten')).toBeVisible();
    await page.getByRole('radio', { name: 'Negativ' }).check();
    await expect(page.getByText('10 von 871 Tieren')).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: '09.10.2024' }).first()).toContainText('BVD-unverdächtig, selbst untersucht');
    expect(sent).toEqual(['chkTseuche2,chkStatus1,chkStatus3', 'chkTseuche2,chkStatus2']);

    expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
    await page.screenshot({ path: `dist-e2e/health-${width}.png` });
    const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
  });
}
