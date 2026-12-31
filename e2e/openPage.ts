import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';

/** CSP as sent by HI-Tier on 2026-12-31. */
const CSP =
  "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'self'; img-src 'self' data:; connect-src 'self'";

const ORIGINAL = '<h1 id="original">Original</h1><a href="logoff.asp">Abmelden</a><input id="alt">';

/**
 * Simulates HI-Tier. Every request is intercepted, nothing reaches the network.
 * The original page has deliberately intrusive styles that must not leak into the app.
 */
export async function openPage(page: Page, url: string, script: string, body = ORIGINAL) {
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/script.js') {
      return route.fulfill({
        body: readFileSync(script),
        contentType: 'text/javascript; charset=utf-8',
        headers: { 'content-security-policy': CSP },
      });
    }
    return route.fulfill({
      contentType: 'text/html; charset=utf-8',
      headers: { 'content-security-policy': CSP },
      body: `<!doctype html><html lang="de"><head><title>HIT</title><style>*{color:red;font-family:serif;font-size:9px}</style></head><body>${body}<script src="/script.js"></script></body></html>`,
    });
  });
  await page.goto(`https://www3.hi-tier.de${url}`);
}
