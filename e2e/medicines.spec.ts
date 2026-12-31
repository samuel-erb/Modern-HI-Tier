import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';

test('sends a zero report after a confirmation', async ({ page }) => {
  let reported = false;
  const sent: URLSearchParams[] = [];
  const form = (period: string, listed: boolean) => `${MENU}<form action="tam_xabawt0m.asp?M=TAM&TAM_GRP=1" method="POST"><select name="cboTAM_PERIOD">
    ${[['252', '2025 / II'], ['261', '2026 / I'], ['262', '2026 / II']].map(([value, text]) => `<option value="${value}" ${value === period ? 'selected' : ''}>${text}</option>`).join('')}</select>
    <input type="submit" name="cmdSubmit" value="Anzeigen">${listed ? list() : ''}</form>`;
  // Like HI-Tier, which only lists the types of use after "Anzeigen"
  const list = () => `<table><tr><td>Nutzungsart</td><td>Auswahl</td><td>Hinweis</td></tr>
    <tr><td>Milchkühe</td><td><input type="checkbox" name="chkAuswahlI1" value="1" ${reported ? 'checked' : ''}></td><td>Hinweis</td></tr>
    <tr><td>Ka. zugegangen</td><td>[--]<input type="hidden" name="chkAuswahlI2" value=""></td><td>Nullmeldung nicht möglich, es liegt eine Meldung zur Arzneimittelverwendung vor.</td></tr></table>
    <input type="submit" name="cmdSubmit" value="Speichern / Stornieren">`;
  await page.clock.setFixedTime('2026-12-31T12:00:00');
  await page.setViewportSize({ width: 360, height: 1000 });
  await openPage(page, '/HitCom/menue.asp#/arzneimittel', 'dist/hi-tier.user.js', MENU, (request) => {
    if (!new URL(request.url()).pathname.endsWith('/tam_xabawt0m.asp')) return undefined;
    const body = new URLSearchParams(request.postDataBuffer()?.toString('latin1') ?? '');
    if (body.get('cmdSubmit')?.startsWith('Speichern')) {
      sent.push(body);
      reported = body.has('chkAuswahlI1');
    }
    return { body: form(body.get('cboTAM_PERIOD') ?? '', body.has('cmdSubmit')) };
  });

  await expect(page.getByRole('radio', { name: '2026 / I', exact: true })).toBeChecked();
  await expect(page.getByText('es liegt eine Meldung zur Arzneimittelverwendung vor')).toBeVisible();
  expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
  await page.screenshot({ path: 'dist-e2e/medicines.png' });
  const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);

  await page.getByRole('button', { name: 'Nullmeldung für Milchkühe melden' }).click();
  expect(sent).toEqual([]);
  await page.getByRole('button', { name: 'Ja, Nullmeldung senden' }).click();
  await expect(page.getByRole('dialog', { name: 'Nullmeldung gespeichert' })).toBeVisible();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByRole('button', { name: 'Nullmeldung für Milchkühe stornieren' })).toBeVisible();
  expect(sent).toHaveLength(1);
});
