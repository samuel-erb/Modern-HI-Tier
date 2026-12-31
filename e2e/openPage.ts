import { readFileSync } from 'node:fs';
import type { Page, Request } from '@playwright/test';

/** CSP as sent by HI-Tier on 2026-12-31. */
const CSP =
  "default-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'; frame-ancestors 'self'; img-src 'self' data:; connect-src 'self'";

const ORIGINAL = '<h1 id="original">Original</h1><a href="logoff.asp">Abmelden</a><input id="alt">';

/** HI-Tier sends windows-1252. Characters outside Latin-1 become entities. */
const encode = (html: string) =>
  Buffer.from(html.replace(/[^\x00-\xff]/gu, (char) => `&#${char.codePointAt(0)};`), 'latin1');

/**
 * Simulates HI-Tier. Every request is intercepted, nothing reaches the network.
 * The original page has deliberately intrusive styles that must not leak into the app.
 */
export async function openPage(
  page: Page,
  url: string,
  script: string,
  body = ORIGINAL,
  /** Answers a request itself, or leaves it to the default page by returning undefined. */
  respond: (request: Request) => { status?: number; contentType?: string; body: string } | undefined = () => undefined,
) {
  await page.route('**/*', async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/script.js') {
      return route.fulfill({
        body: readFileSync(script),
        contentType: 'text/javascript; charset=utf-8',
        headers: { 'content-security-policy': CSP },
      });
    }
    const own = respond(route.request());
    if (own?.contentType) return route.fulfill(own);
    return route.fulfill({
      status: own?.status ?? 200,
      contentType: 'text/html; charset=windows-1252',
      headers: { 'content-security-policy': CSP },
      body: encode(`<!doctype html><html lang="de"><head><title>HIT</title><style>*{color:red;font-family:serif;font-size:9px}</style></head><body>${own?.body ?? body}<script src="/script.js"></script></body></html>`),
    });
  });
  await page.goto(`https://www3.hi-tier.de${url}`);
}
