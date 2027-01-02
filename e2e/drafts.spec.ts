import { expect, test } from '@playwright/test';
import { openPage } from './openPage';

const SCRIPT = 'dist/hi-tier.user.js';
const MENU = '<a href="logoff.asp?x=1">Abmelden</a>';
const LOGIN = `<form action="login.asp" method="POST"><input name="txtLogonBnr12"><input name="txtLogonPasswort" type="password">
  <select name="cboLogonUsrTout"><option selected>20</option></select><input name="cmdSubmit" type="submit" value="Anmelden"></form>`;
const HERD_FORM = `${MENU}<input name="txtAnzeigeBnr12" value="09 000 000 0001">`;
const BIRTH = `${MENU}<form action="l_gebu.asp" method="POST"><input name="txtGebLom"><input type="hidden" name="txtKeyL"><input name="txtGebdat"><input name="txtMutterLom">
  <select name="cboRasse"><option value="11">11 Fleckvieh</option></select><input type="radio" name="radGeschlecht" value="2"><input type="radio" name="radGeschlecht" value="1">
  <input type="radio" name="radMehrling" value="0"><input type="radio" name="radMehrling" value="1"><input type="submit" name="cmdSubmit" value="Einfügen"></form>`;

test('a report survives an expired session and is offered after signing in, but not after signing out', async ({ page }) => {
  let signedIn = true;
  await page.setViewportSize({ width: 390, height: 844 });
  await openPage(page, '/HitCom/menue.asp#/melden/geburt', SCRIPT, MENU, (request) => {
    const { pathname } = new URL(request.url());
    const post = request.method() === 'POST';
    if (pathname.endsWith('/Codes/RASSE')) return { contentType: 'application/json', body: JSON.stringify([{ CODE: 'FL', CODETEXT: 'Fleckvieh' }]) };
    if (pathname.startsWith('/HitCom3/')) return { status: 400, contentType: 'application/json', body: '[]' };
    if (pathname.endsWith('/login.asp')) {
      signedIn ||= post;
      return { body: post ? MENU : LOGIN };
    }
    if (pathname.endsWith('/logoff.asp')) signedIn = false;
    if (!signedIn) return { body: LOGIN };
    if (pathname.endsWith('/bestreg.asp')) return { body: HERD_FORM };
    return pathname.endsWith('/l_gebu.asp') ? { body: BIRTH } : undefined;
  });
  const main = page.getByRole('main');
  await main.getByLabel('Ohrmarke des Kalbs', { exact: true }).fill('DE 09 000 00021');
  await main.getByLabel('Ohrmarke der Mutter').fill('DE 09 000 00001');
  await main.getByRole('radio', { name: 'Weiblich' }).check();
  await main.getByRole('group', { name: 'Mehrling' }).getByRole('radio', { name: 'Nein' }).check();
  await main.getByRole('button', { name: 'Rasse auswählen' }).click();
  await page.getByRole('searchbox', { name: 'Rasse hinzufügen' }).fill('Fleck');
  await page.getByRole('button', { name: 'Fleckvieh hinzufügen' }).click();
  await main.getByRole('button', { name: 'Weiter zur Prüfung' }).click();
  signedIn = false;
  await main.getByRole('button', { name: 'Geburt an HI-Tier senden' }).click();
  await expect(main.getByText('Deine Sitzung ist abgelaufen.')).toBeVisible();

  const signIn = async () => {
    await page.goto('https://www3.hi-tier.de/HitCom/login.asp');
    await page.getByRole('textbox', { name: 'Betriebsnummer' }).fill('09 000 000 0001');
    await page.getByLabel('PIN', { exact: true }).fill('Test$1234');
    await page.getByRole('main').getByRole('button', { name: 'Anmelden', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Heute' })).toBeVisible();
  };
  await signIn();
  const link = main.getByRole('link', { name: 'Geburt: DE 09 000 00021' });
  await expect(link).toBeInViewport();
  await page.screenshot({ path: 'dist-e2e/drafts-390.png' });
  await link.click();
  await expect(main.getByText('Deine Eingaben von vorhin sind noch da.')).toBeVisible();
  await expect(main.getByLabel('Ohrmarke der Mutter')).toHaveValue('DE 09 000 00001');
  await expect(main.getByRole('radio', { name: 'Weiblich' })).toBeChecked();

  await main.getByRole('button', { name: 'Abmelden' }).click();
  await expect(page.getByRole('heading', { name: 'Bei HI-Tier anmelden' })).toBeVisible();
  await signIn();
  await expect(main.getByText('Etwas melden')).toBeVisible();
  await expect(main.getByText('Noch nicht gesendet')).toHaveCount(0);
});
