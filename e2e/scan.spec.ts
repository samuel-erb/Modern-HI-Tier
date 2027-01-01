import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { drawBarcode, withCheckDigit } from '../src/scan/drawBarcode';
import { openPage } from './openPage';

const VIDEO = resolve('dist-e2e/scan.y4m');
const MENU = '<a href="logoff.asp">Abmelden</a>';
const FORM = `${MENU}<form action="bestreg.asp" method="POST"><input name="txtAnzeigeBnr12" value="09 000 000 0001">
  <input name="txtAnzeigeVon"><input name="txtAnzeigeBis"><input type="radio" name="radBRForm" value="5"><input type="radio" name="radBRComp" value="0">
  <input type="submit" name="cmdSubmit" value="Anzeigen"></form>`;
const HERD = readFileSync('src/fixtures/v1/herd.html', 'utf8');

/** A video of one still picture, which Chrome uses as the camera */
function writeVideo() {
  const { width, height, data } = drawBarcode(withCheckDigit('09000004170'), { width: 720, height: 1280, narrow: 5, barHeight: 80, tilt: 5 });
  const light = Buffer.alloc(width * height, 0).map((_, i) => data[i * 4 + 1]!);
  const frame = Buffer.concat([Buffer.from('FRAME\n'), light, Buffer.alloc((width * height) / 2, 128)]);
  mkdirSync('dist-e2e', { recursive: true });
  writeFileSync(VIDEO, Buffer.concat([Buffer.from(`YUV4MPEG2 W${width} H${height} F10:1 Ip A1:1 C420jpeg\n`), frame, frame]));
}
writeVideo();
test.describe.configure({ mode: 'default' });

test.use({
  viewport: { width: 390, height: 844 },
  launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-video-capture=${VIDEO}`] },
});

test('opens the animal whose ear tag the camera sees', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp#/heute', 'dist/hi-tier.user.js', MENU);
  await page.getByRole('button', { name: 'Ohrmarke scannen' }).click();
  await expect(page).toHaveURL(/#\/tiere\/DE0900000417$/);
  await expect(page.getByRole('dialog', { name: 'Ohrmarke scannen' })).toHaveCount(0);
});

test('fills in the ear tag of the calf and keeps the other input', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp#/melden/geburt', 'dist/hi-tier.user.js', MENU);
  await page.getByLabel('Ohrmarke der Mutter').fill('DE 09 000 00001');
  await page.getByRole('button', { name: 'Ohrmarke des Kalbs scannen' }).click();
  await expect(page.getByLabel('Ohrmarke des Kalbs', { exact: true })).toHaveValue('DE 09 000 00417');
  await expect(page.getByLabel('Ohrmarke der Mutter')).toHaveValue('DE 09 000 00001');
});

test('offers a photo if there is no camera', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('', 'NotAllowedError'));
  });
  await openPage(page, '/HitCom/menue.asp#/tiere', 'dist/hi-tier.user.js', MENU, (request) => (request.url().endsWith('/bestreg.asp') ? { body: HERD } : undefined));
  await page.getByRole('button', { name: 'Ohrmarke scannen' }).click();
  await expect(page.getByRole('alert')).toContainText('nicht erlaubt');
  const { violations } = await new AxeBuilder({ page }).include('#hi-tier-neu').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
  expect(violations.map(({ id, nodes }) => [id, nodes[0]?.html])).toEqual([]);

  const { width, height, data } = drawBarcode(withCheckDigit('09000004170'), { width: 700, height: 500, narrow: 4, tilt: 24 });
  const photo = await page.evaluate(
    async ([pixels, w, h]) => {
      const bytes = Uint8ClampedArray.from(atob(pixels), (char) => char.charCodeAt(0));
      const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
      canvas.getContext('2d')!.putImageData(new ImageData(bytes, w, h), 0, 0);
      return canvas.toDataURL('image/png').split(',')[1]!;
    },
    [Buffer.from(data).toString('base64'), width, height] as const,
  );
  await page.locator('input[type=file]').setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from(photo, 'base64') });
  await expect(page).toHaveURL(/#\/tiere\/DE0900000417$/);
});

test('shows the camera with a frame', async ({ page }) => {
  await page.addInitScript(() => {
    // Nothing to recognize, so the dialog stays open.
    const original = CanvasRenderingContext2D.prototype.getImageData;
    CanvasRenderingContext2D.prototype.getImageData = function (x, y, w, h) {
      return new ImageData(original.call(this, x, y, w, h).width, h);
    };
  });
  await openPage(page, '/HitCom/menue.asp#/heute', 'dist/hi-tier.user.js', MENU);
  await page.screenshot({ path: 'dist-e2e/scan-today.png' });
  await page.getByRole('button', { name: 'Ohrmarke scannen' }).click();
  await expect(page.getByText('Halte den Strichcode der Ohrmarke in den Rahmen.')).toBeVisible();
  await page.screenshot({ path: 'dist-e2e/scan-camera.png' });
  await page.getByRole('button', { name: 'Von Hand eingeben' }).click();
  await expect(page).toHaveURL(/#\/tiere$/);
});

test('reports a birth from the page of a cow', async ({ page }) => {
  await openPage(page, '/HitCom/menue.asp#/tiere/DE0900000001', 'dist/hi-tier.user.js', MENU, (request) => {
    if (!request.url().endsWith('/bestreg.asp')) return undefined;
    return { body: request.method() === 'POST' ? HERD : FORM };
  });
  await page.getByRole('link', { name: 'Geburt melden' }).click();
  await expect(page.getByLabel('Ohrmarke der Mutter')).toHaveValue('DE 09 000 00001');
});
