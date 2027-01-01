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
    await page.getByRole('radio', { name: 'Negativ' }).check();
    await expect(page.getByText('10 von 871 Tieren')).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: '09.10.2024' }).first()).toContainText('BVD-unverdächtig, selbst untersucht');
    expect(sent).toEqual(['chkTseuche2,chkStatus1,chkStatus3', 'chkTseuche2,chkStatus2']);

    expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
    await page.screenshot({ path: `dist-e2e/health-${width}.png` });
    const parts = page.getByRole('navigation', { name: 'Gesundheit' });
    await parts.getByRole('link', { name: 'Betrieb' }).click();
    await expect(page.getByText('Das muss dein Veterinäramt erst freischalten')).toBeVisible();
    // The choice made before is still there.
    await parts.getByRole('link', { name: 'Tiere' }).click();
    await expect(page.getByText('10 von 871 Tieren')).toBeVisible();
    expect(sent).toHaveLength(2);
    const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
  });
}

const report = (name: string) => readFileSync(`src/fixtures/v1/${name}.html`, 'utf8');
const REPORT_FORM = `${MENU}<form method="POST"><input type="text" name="txtAnzeigeBnr_XIP" value="09 000 000 0001"><input type="text" name="txtAnzeigeDatVB">
  ${['radAnzeigeGrenz', 'radAnzeigeSort', 'radAnzeigeUmf'].map((name) => [0, 3, 4].map((i) => `<input type="radio" name="${name}" value="${i}">`).join('')).join('')}
  <input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const CODES: Record<string, [string, string][]> = {
  GEN_ERG: [['POS', 'positiv'], ['NEG', 'negativ']],
  TSN_SEUCHE: [['PTB', 'Paratuberkulose']],
  IMPF_ZWECK: [['BTV', 'BTV-8, Blue Tongue (Serotyp 8)']],
  TIERART: [['RIN', 'Rinder']],
};

for (const width of [360, 1280]) {
  test(`shows test results and vaccinations at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await openPage(page, '/HitCom/menue.asp#/gesundheit/befunde', 'dist/hi-tier.user.js', MENU, (request) => {
      const { pathname } = new URL(request.url());
      const set = CODES[pathname.split('/').pop()!];
      if (set) return { contentType: 'application/json', body: JSON.stringify(set.map(([CODE, CODETEXT]) => ({ CODE, CODETEXT }))) };
      const file = { 'meldunggen.asp': 'test-results', 'meldungimpf.asp': 'vaccinations', 'meldungimpf_b.asp': 'herd-vaccinations' }[pathname.split('/').pop()!];
      if (!file) return undefined;
      const body = new URLSearchParams(request.postData() ?? '');
      if (!body.has('cmdSubmit')) return { body: REPORT_FORM };
      return { body: report(body.get('txtAnzeigeDatVB') && file === 'test-results' ? file : `${file}-found`) };
    });
    await expect(page.getByText('In den letzten 12 Monaten zeigt HI-Tier kein Untersuchungsergebnis.')).toBeVisible();
    await page.getByRole('radio', { name: 'Alle' }).check();
    await expect(page.getByText('2 Ergebnisse, neueste zuerst')).toBeVisible();
    await expect(page.getByRole('row').nth(1)).toContainText('positiv');
    await expect(page.getByRole('row').nth(1)).toContainText('Paratuberkulose');
    await expect(page.getByRole('row').nth(2)).toContainText('Tank 1');
    await page.screenshot({ path: `dist-e2e/test-results-${width}.png` });

    await page.getByRole('navigation', { name: 'Gesundheit' }).getByRole('link', { name: 'Impfungen' }).click();
    await expect(page.getByText('2 Impfungen, neueste zuerst')).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: '2 Rinder' })).toBeVisible();
    await expect(page.getByText('T11').filter({ visible: true })).toHaveCount(1);
    await page.screenshot({ path: `dist-e2e/vaccinations-${width}.png` });
    expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
    const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
  });
}
