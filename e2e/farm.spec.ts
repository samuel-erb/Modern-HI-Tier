import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const FARM = readFileSync('src/fixtures/v1/farm-details.html', 'utf8');
const FOUND = readFileSync('src/fixtures/v1/authorizations-found.html', 'utf8');
const NONE = `${FOUND.slice(0, FOUND.indexOf('<div class="fehlerliste">'))}<div class="fehlerliste"><strong><span>1 Hinweis</span>:</strong><br><div><span>Keine Vollmachten gefunden.</span></div></div>`;

for (const width of [360, 1280]) {
  test(`shows the farm, revokes and grants an authorization at ${width} px`, async ({ page }) => {
    let stored = true;
    const changes: string[] = [];
    await page.setViewportSize({ width, height: 1300 });
    await openPage(page, '/HitCom/menue.asp#/betrieb', 'dist/hi-tier.user.js', MENU, (request) => {
      const { pathname } = new URL(request.url());
      const body = new URLSearchParams(request.postData() ?? '');
      if (pathname.endsWith('/l_betr.asp')) return { body: FARM };
      if (!pathname.endsWith('/btr_zsv.asp')) return undefined;
      if (body.has('cmdInsert') || body.has('cmdStorno')) {
        stored = body.has('cmdInsert');
        changes.push(`${stored ? 'grant' : 'revoke'} ${body.get('txtBnrNehmerP')} ${body.get('codeTypZuo')}`);
      }
      return { body: stored ? FOUND : NONE };
    });
    await expect(page.getByText('Musterhof')).toBeVisible();
    await page.screenshot({ path: `dist-e2e/farm-${width}.png` });

    await page.getByRole('navigation', { name: 'Betrieb' }).getByRole('link', { name: 'Vollmachten' }).click();
    await expect(page.getByText('bis auf Widerruf', { exact: false }).first()).toBeVisible();
    await expect(page.getByText('Beispiel Beratung')).toBeVisible();
    await page.screenshot({ path: `dist-e2e/authorizations-${width}.png`, fullPage: true });
    expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
    const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);

    await page.getByRole('button', { name: /an 09 000 000 0002 widerrufen/ }).click();
    await page.getByRole('button', { name: 'Nicht widerrufen' }).click();
    expect(changes).toEqual([]);
    await page.getByRole('button', { name: /an 09 000 000 0002 widerrufen/ }).click();
    await page.getByRole('button', { name: 'Ja, widerrufen' }).click();
    await page.getByRole('button', { name: 'Fertig' }).click();
    await expect(page.getByText('Du hast keine Vollmacht erteilt.')).toBeVisible();

    await page.getByRole('button', { name: 'Vollmacht prüfen' }).click();
    await expect(page.getByLabel('Betriebsnummer des Bevollmächtigten')).toBeFocused();
    await page.getByLabel('Betriebsnummer des Bevollmächtigten').fill('09 000 000 0002');
    await page.getByLabel('Art der Vollmacht').selectOption('11');
    await page.getByRole('button', { name: 'Vollmacht prüfen' }).click();
    await page.screenshot({ path: `dist-e2e/authorization-confirm-${width}.png` });
    await page.getByRole('button', { name: 'Ja, Vollmacht erteilen' }).click();
    await page.getByRole('button', { name: 'Fertig' }).click();
    await expect(page.getByText('Name nicht freigegeben')).toBeVisible();
    await expect(page.getByLabel('Betriebsnummer des Bevollmächtigten')).toHaveValue('');
    expect(changes).toEqual(['revoke 09 000 000 0002 11', 'grant 090000000002 11']);
  });
}
