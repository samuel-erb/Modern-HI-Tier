import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { openPage } from './openPage';

// Takes the pictures for the README from invented data: npm run images
test.skip(!process.env.README_IMAGES, 'only on request');
test.use({ deviceScaleFactor: 2 });

const read = (name: string) => readFileSync(`src/fixtures/v1/${name}.html`, 'utf8');
const MENU = '<a href="logoff.asp">Abmelden</a>';
const HERD_FORM = `${MENU}<form action="bestreg.asp" method="POST"><input name="txtAnzeigeBnr12" value="09 000 000 0001">
  <input name="txtAnzeigeVon"><input name="txtAnzeigeBis"><input type="radio" name="radBRForm" value="5"><input type="radio" name="radBRComp" value="0">
  <input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const STOCK_FORM = `${MENU}<form action="lomseriev.asp" method="POST"><input name="txtAnzeigeBnr12"><input type="submit" name="cmdSubmit" value="Daten anzeigen"></form>`;
const STOCK = `${MENU}<table><tr><td>DE 09 000 00021<br><a>neue Geburtsmeldung</a></td></tr></table>`;
const BREEDS = [['FL', 'Fleckvieh'], ['XFF', 'Kreuzung Fleischrind'], ['XZF', 'Kreuzung Zweinutzung'], ['BV', 'Braunvieh'], ['LIM', 'Limousin'], ['AU', 'Aubrac']];
const PAGES: Record<string, string> = {
  'vorglist.asp': read('issues'),
  'meldung.asp': read('reports'),
  'neuigkeiten.asp': read('news'),
  // The recorded page belongs to another animal, so its birth has to match this one.
  'einztier.asp': read('animal').replaceAll('06.10.2024', '28.01.2024').replaceAll('21.07.2025', '31.01.2025'),
  'l_kalbun.asp': read('calvings-found').replaceAll(/(06\.10\.2024|12\.09\.2023)/g, '12.02.2026'),
};

async function open(page: Page, hash: string, width: number, height: number, name: string) {
  await page.setViewportSize({ width, height });
  await page.clock.setFixedTime('2026-12-31T12:00:00');
  await openPage(page, `/HitCom/menue.asp#/${hash}`, 'dist/hi-tier.user.js', MENU, (request) => {
    const path = new URL(request.url()).pathname;
    const file = path.split('/').pop()!;
    const post = request.method() === 'POST';
    if (path.endsWith('/Codes/RASSE')) {
      return { status: 200, contentType: 'application/json', body: JSON.stringify(BREEDS.map(([CODE, CODETEXT]) => ({ CODE, CODETEXT }))) };
    }
    if (file === 'bestreg.asp') return { body: post ? read('herd') : HERD_FORM };
    if (file === 'lomseriev.asp') return { body: post ? STOCK : STOCK_FORM };
    return PAGES[file] ? { body: PAGES[file] } : undefined;
  });
  await page.waitForTimeout(1_000);
  await expect(page.getByText(/geladen …/)).toHaveCount(0);
  await page.screenshot({ path: `docs/images/${name}.png` });
}

test('herd', ({ page }) => open(page, 'tiere', 1280, 800, 'herd'));
test('animal', ({ page }) => open(page, 'tiere/DE0900000005', 1280, 1000, 'animal'));
test('today on a phone', ({ page }) => open(page, 'heute', 390, 844, 'phone-today'));
test('herd on a phone', ({ page }) => open(page, 'tiere', 390, 844, 'phone-herd'));
test('birth on a phone', ({ page }) => open(page, 'melden/geburt/DE0900000007', 390, 844, 'phone-birth'));
