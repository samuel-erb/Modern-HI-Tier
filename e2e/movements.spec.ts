import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

const MENU = '<a href="logoff.asp">Abmelden</a>';
const HERD_FORM = `${MENU}<form action="bestreg.asp" method="POST"><input name="txtAnzeigeBnr12" value="09 000 000 0001">
  <input name="txtAnzeigeVon"><input name="txtAnzeigeBis"><input type="radio" name="radBRForm" value="5"><input type="radio" name="radBRComp" value="0">
  <input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const read = (name: string) => readFileSync(`src/fixtures/v1/${name}.html`, 'utf8');
const [HERD, REPORTS] = [read('herd'), read('reports')];

const notice = (heading: string, text: string) => `<p><strong><a name="FTXZ">Es gibt <font>1 ${heading}</font>:</a></strong><br><font>${text}</font></p>`;
const form = (key = '', date = '', extra = '') => `${MENU}${extra}<form action="l_beweg.asp" method="POST">
  <input type="radio" name="radBewegungsart" value="1"><input type="radio" name="radBewegungsart" value="2" checked>
  <input name="txtBewLom"><input type="hidden" name="txtKeyL" value="${key}"><input name="txtBewdat"><input type="hidden" name="txtKeyD" value="${date}">
  <input name="txtAndererBnr12">${['Einfügen', 'Stornieren', 'Suchen'].map((v) => `<input type="submit" name="cmdSubmit" value="${v}">`).join('')}</form>`;

/** A HI-Tier that keeps departures. It refuses the animal ending in 00003. */
async function open(page: Page, hash: string) {
  const stored: string[] = [];
  const pressed: string[] = [];
  await openPage(page, `/HitCom/menue.asp${hash}`, 'dist/hi-tier.user.js', MENU, (request) => {
    const name = new URL(request.url()).pathname.split('/').pop()!;
    const post = request.method() === 'POST';
    if (name === 'bestreg.asp') return { body: post ? HERD : HERD_FORM };
    if (name === 'meldung.asp') return { body: REPORTS };
    if (name !== 'l_beweg.asp') return undefined;
    if (!post) return { body: form() };
    const fields = new URLSearchParams(request.postDataBuffer()!.toString('latin1').replace('%FC', '%C3%BC'));
    const [tag, date, button] = [fields.get('txtBewLom')!, fields.get('txtBewdat')!, fields.get('cmdSubmit')!];
    pressed.push(button);
    const id = `${tag}/${date}`;
    const key = `27600${tag.replace(/\D/g, '')}`;
    if (button === 'Suchen') return { body: tag.endsWith('9') ? form() : form(key, date) };
    if (tag.endsWith('00003')) return { body: form('', '', notice('Fehler', 'Das Tier ist gesperrt.')) };
    if (button === 'Einfügen') stored.push(id);
    const verb = button === 'Einfügen' ? 'eingefügt' : 'storniert';
    return { body: form(key, date, notice('Erfolgsmeldung', `Abgangsmeldung für das Tier ${tag} zum ${date} erfolgreich in der Zentrale ${verb}!`)) };
  });
  return { stored, pressed };
}

test('reports several animals from the herd and shows a receipt', async ({ page }) => {
  const { stored, pressed } = await open(page, '#/tiere');
  for (const tag of ['DE 09 000 00001', 'DE 09 000 00003']) await page.getByRole('checkbox', { name: `${tag} auswählen` }).check();
  await page.getByRole('link', { name: 'Abgang für 2 Tiere melden' }).click();
  await expect(page.getByRole('heading', { name: 'Abgang melden' })).toBeFocused();
  await expect(page.getByText('Bestand wird geladen')).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Weiteres Tier' }).fill('00005');
  await page.keyboard.press('Enter');
  await page.getByRole('radio', { name: 'Gestern' }).check();
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await expect(page.getByRole('list', { name: 'Zu meldende Tiere' }).getByRole('listitem')).toHaveCount(3);
  expect(pressed).toEqual([]);

  await page.getByRole('button', { name: '3 Abgänge an HI-Tier senden' }).click();
  await expect(page.getByText('HI-Tier hat 2 von 3 Meldungen bestätigt.')).toBeVisible();
  await expect(page.getByText('Das Tier ist gesperrt.')).toBeVisible();
  expect(pressed).toEqual(['Einfügen', 'Einfügen', 'Einfügen']);
  expect(stored).toHaveLength(2);
  await page.getByRole('button', { name: 'Nicht gesendete bearbeiten' }).click();
  await expect(page.getByRole('list', { name: 'Ausgewählte Tiere' }).getByRole('listitem')).toHaveCount(1);
});

test('nothing is sent while something is missing', async ({ page }) => {
  const { pressed } = await open(page, '#/melden/zugang');
  await page.getByRole('radio', { name: 'Anderer Tag' }).check();
  await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  await expect(page.getByText('Füge mindestens ein Tier hinzu.')).toBeVisible();
  await expect(page.getByText('Wähle ein Datum.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Zugang melden' })).toBeVisible();
  expect(pressed).toEqual([]);
});

test('cancels a report only after a confirmation', async ({ page }) => {
  const { pressed } = await open(page, '#/heute');
  await page.getByRole('button', { name: 'Abgang von DE 09 000 00001 am 14.01.2026 stornieren' }).click();
  await expect(page.getByRole('dialog', { name: 'Abgang stornieren?' })).toBeVisible();
  expect(pressed).toEqual([]);
  await page.getByRole('button', { name: 'Ja, stornieren' }).click();
  await expect(page.getByRole('dialog', { name: 'Abgang storniert' })).toBeVisible();
  expect(pressed).toEqual(['Suchen', 'Stornieren']);
  await page.getByRole('link', { name: 'Neu melden' }).click();
  await expect(page).toHaveURL(/#\/melden\/abgang\/DE0900000001$/);
});

for (const width of [360, 1280]) {
  test(`flow is accessible at ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await open(page, '#/melden/abgang/DE0900000001+DE0900000099');
    await expect(page.getByText('Bestand wird geladen')).toHaveCount(0);
    for (const step of ['enter', 'check', 'send']) {
      if (step === 'check') await page.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
      if (step === 'send') {
        await page.getByRole('button', { name: /an HI-Tier senden/ }).click();
        await expect(page.getByText(/^Geschafft/)).toBeVisible();
      }
      expect(await page.locator('main').evaluate((main) => main.scrollWidth <= main.clientWidth)).toBe(true);
      await page.screenshot({ path: `dist-e2e/movement-${step}-${width}.png` });
      const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);
    }
  });
}
