import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { proposalPage, type Row } from '../src/fixtures/medicineHerd';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';

const USES = readFileSync('src/fixtures/v1/tam-usage.html', 'utf8');
const USES_FORM = `${MENU}<form action="tam_meldungxabaw.asp?M=TAM&TAM_GRP=1" method="POST">
  <select name="cboTAM_PERIODvon"><option value=""></option></select><select name="cboTAM_PERIODbis"><option value=""></option></select>
  <input type="radio" name="radAnzeigeSort" value="2"><input type="radio" name="radAnzeigeUmf" value="0"><input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;

test('stores a zero report and the herd after a confirmation', async ({ page }) => {
  let reported = false;
  let herdSaved = false;
  const stored = (row: Row) => (herdSaved ? row.map((cell, i) => (i > 0 && i % 2 === 0 ? row[i - 1]! : cell)) : row);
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
    const { pathname } = new URL(request.url());
    const body = new URLSearchParams(request.postDataBuffer()?.toString('latin1') ?? '');
    if (pathname.endsWith('/tam_bestand_rind.asp')) {
      if (body.get('cmdSubmit')?.endsWith('Speichern')) herdSaved = true;
      return {
        body: proposalPage(stored(['01.01.2026', 6, '-', 24, '-']), [
          stored(['14.02.2026', 2, '-', '', '-', '', '-', 1, '-']),
          stored(['03.05.2026', '', '-', 3, '-', 1, '-', '', '-']),
        ]),
      };
    }
    if (pathname.endsWith('/tam_meldungxabaw.asp')) return { body: body.has('cmdSubmit') ? USES : USES_FORM };
    if (pathname.endsWith('/Codes/TAMB_FORM')) {
      return { contentType: 'application/json', body: JSON.stringify([{ CODE: 'RN6', CODETEXT: 'Mastrinder ab 12 Mo, ggf. ABM-mitteilungspfl.' }]) };
    }
    if (!pathname.endsWith('/tam_xabawt0m.asp')) return undefined;
    if (body.get('cmdSubmit')?.startsWith('Speichern')) {
      sent.push(body);
      reported = body.has('chkAuswahlI1');
    }
    return { body: form(body.get('cboTAM_PERIOD') ?? '', body.has('cmdSubmit')) };
  });

  await expect(page.getByRole('radio', { name: '2026 / I', exact: true })).toBeChecked();
  await expect(page.getByText('es liegt eine Meldung zur Arzneimittelverwendung vor')).toBeVisible();
  const use = page.getByRole('listitem').filter({ hasText: 'Musterpräparat A' });
  await expect(use).toContainText('15.02.2025, 4 Tiere, 47,63 ml, 7 Behandlungstage');
  await expect(use.getByText('Mastrinder ab 12 Mo', { exact: true })).toBeVisible();
  await expect(page.getByRole('region', { name: 'Milchkühe' }).getByRole('row', { name: '03.05.2026' })).toContainText('24');
  expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
  await page.setViewportSize({ width: 360, height: 2700 });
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

  await page.getByRole('button', { name: 'Vorschlag übernehmen' }).click();
  expect(herdSaved).toBe(false);
  await expect(page.getByRole('dialog', { name: 'Tierbestand übernehmen?' })).toContainText('6 Kälber zugeg., 24 Milchkühe am 01.01.2026');
  await page.getByRole('button', { name: 'Ja, Bestand speichern' }).click();
  await expect(page.getByRole('dialog', { name: 'Tierbestand gespeichert' })).toBeVisible();
  await page.getByRole('button', { name: 'Fertig' }).click();
  await expect(page.getByText('stimmt mit deinen Meldungen überein')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Vorschlag übernehmen' })).toHaveCount(0);
});
