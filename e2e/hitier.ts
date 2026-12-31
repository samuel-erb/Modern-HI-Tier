import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

/** Sicherheitsregeln, wie HI-Tier sie am 31.12.2026 mitschickt. */
const CSP =
  "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'self'; img-src 'self' data:; connect-src 'self'";

const ORIGINAL = '<h1 id="original">Original</h1><a href="logoff.asp">Abmelden</a><input id="alt">';

/**
 * Stellt HI-Tier nach. Jede Anfrage wird abgefangen, es geht nichts ins Netz.
 * Das Original hat absichtlich aufdringliche Stile, die nicht in die App gelangen dürfen.
 */
export async function oeffne(page: Page, adresse: string, skript: string, inhalt = ORIGINAL) {
  await page.route('**/*', async (route) => {
    const pfad = new URL(route.request().url()).pathname;
    if (pfad === '/skript.js') {
      return route.fulfill({
        body: readFileSync(skript),
        contentType: 'text/javascript; charset=utf-8',
        headers: { 'content-security-policy': CSP },
      });
    }
    return route.fulfill({
      contentType: 'text/html; charset=utf-8',
      headers: { 'content-security-policy': CSP },
      body: `<!doctype html><html lang="de"><head><title>HIT</title><style>*{color:red;font-family:serif;font-size:9px}</style></head><body>${inhalt}<script src="/skript.js"></script></body></html>`,
    });
  });
  await page.goto(`https://www3.hi-tier.de${adresse}`);
}
