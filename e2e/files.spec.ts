import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const fixture = (name: string) => readFileSync(`src/fixtures/v1/${name}.html`, 'utf8');

async function expectClean(page: Page) {
  expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
  const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
}

for (const width of [360, 1280]) {
  test(`sends reports from a file at ${width} px`, async ({ page }) => {
    const sent: string[] = [];
    await page.setViewportSize({ width, height: 1100 });
    await openPage(page, '/HitCom/menue.asp#/melden', 'dist/hi-tier.user.js', MENU, (request) => {
      if (!request.url().endsWith('/l_upload1.asp')) return undefined;
      const body = request.postDataBuffer()?.toString('utf8');
      if (!body) return { body: fixture('upload-form') };
      expect(request.headers().referer).toContain('/l_upload1.asp');
      const button = /name="cmdSubmit"\s+(\S+)/.exec(body)![1]!;
      sent.push(`${button} ${/name="radUplForce"\s+(\d)/.exec(body)![1]} ${body.match(/;DE 09/g)!.length}`);
      if (button === 'Testen') return { body: fixture('upload-check') };
      if (sent.length === 2) return { body: fixture('upload-result') };
      const all = fixture('upload-result').replace(/<table><tr><th>Satz[\s\S]*?<\/table>/, '').replace(/, nicht gespeichert<\/td><td>1/g, ', nicht gespeichert</td><td>0');
      return { body: all.replace('1 Fehler', '1 Erfolgsmeldung') };
    });
    await page.getByRole('link', { name: 'Aus Datei', exact: true }).click();
    await page.getByRole('radio', { name: 'Abgang' }).check();
    await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
    await expect(page.getByText('Wähle eine Datei aus.')).toBeInViewport();

    const row = (tag: string) => `276090000000001;${tag};01.01.2027\r\n`;
    await page.locator('input[type=file]').setInputFiles({
      name: 'abgang.csv', mimeType: 'text/csv', buffer: Buffer.from(`BNR15;LOM;ABGA_DAT\r\n${row('DE 09 000 00001')}${row('DE 09 000 00002')}${row('DE 09')}`),
    });
    await expect(page.getByText('abgang.csv, 3 Meldungen')).toBeVisible();
    await page.getByText('So muss die Datei aussehen').click();
    await page.screenshot({ path: `dist-e2e/file-enter-${width}.png` });
    await expectClean(page);

    await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
    await expect(page.getByRole('heading', { name: 'Datei prüfen' })).toBeFocused();
    await page.screenshot({ path: `dist-e2e/file-check-${width}.png` });
    await expectClean(page);
    await page.getByRole('button', { name: '3 Meldungen senden' }).click();
    await expect(page.getByText('1 Meldung gespeichert.')).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: 'Zeile 4' })).toContainText('ist ungültig');
    await page.screenshot({ path: `dist-e2e/file-result-${width}.png` });
    await expectClean(page);

    await page.getByRole('button', { name: 'Nachfrage bestätigen und senden' }).click();
    await expect(page.getByText('2 Meldungen gespeichert.')).toBeVisible();
    await expect(page.getByText('HI-Tier fragt nach')).toHaveCount(0);
    expect(sent).toEqual(['Testen 0 3', 'Einfügen 0 3', 'Einfügen 1 1']);
  });

  test(`finds the office in charge at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await openPage(page, '/HitCom/menue.asp#/betrieb/aemter', 'dist/hi-tier.user.js', MENU, (request) => {
      const { pathname } = new URL(request.url());
      if (pathname.endsWith('/l_betr.asp')) return { body: `${MENU}<form><input name="txtAnzeigeBnr12" value="09 000 000 0001"></form>` };
      return pathname.endsWith('/betrl_tx.asp') ? { body: fixture('offices-found') } : undefined;
    });
    await expect(page.getByText('2 Stellen')).toBeVisible();
    await expect(page.getByLabel('Bundesland')).toHaveValue('9');
    await page.screenshot({ path: `dist-e2e/offices-${width}.png` });
    await page.getByLabel('Ort oder Name').fill('musterst');
    await expect(page.getByText('1 Stelle', { exact: true })).toBeVisible();
    await expectClean(page);
  });
}
