import { type Area, type Feature, catalog } from '../catalog/catalog';

type Place = Pick<Location, 'origin' | 'pathname'>;

/** The live system is at /HitCom/, the public test database at /HitTest/. */
export const isTestSystem = (place: Place) => /^\/HitTest\//i.test(place.pathname);
export const basePath = (place: Place) => (isTestSystem(place) ? '/HitTest/' : '/HitCom/');

export const areaHash = (area: Area) => `#/${area.toLowerCase()}`;

/** V.1 pages from submenus expect to be told which menu they were opened from. */
function menuParams(page: string, feature: Feature): string {
  if (page.startsWith('tam_')) return '?M=TAM&TAM_GRP=1';
  return feature.area === 'Gesundheit' ? '?M=GES' : '';
}

export function classicUrl(page: string, feature: Feature, place: Place): { href: string; external: boolean } {
  const url = new URL(encodeURI(page), place.origin + basePath(place));
  // The script does not run outside the reporting program or in PDFs, so there would be no way back.
  const external = !url.pathname.startsWith(basePath(place)) || url.pathname.endsWith('.pdf');
  return { href: url.pathname + (external ? '' : menuParams(page, feature)), external };
}

/** Like URL.parse, which Safari only has since version 18. */
export function parseUrl(href: string, base: string): URL | undefined {
  try {
    return new URL(href, base);
  } catch {
    return undefined;
  }
}

/** Turns a link written by V.1 into an address of this server. Undefined if it leaves the reporting program. */
export function linkFromV1(href: string, place: Place): string | undefined {
  const url = parseUrl(href, place.origin + basePath(place));
  return url?.origin === place.origin && url.pathname.startsWith(basePath(place)) ? url.pathname + url.search : undefined;
}

/** File name relative to the reporting program, for example "hilfe/faq.asp". */
const pageOf = (place: Place) => place.pathname.slice(basePath(place).length).toLowerCase();

const MENU_PAGES = catalog.find((f) => f.id === 'menus')!.pages;
const SIGNED_OUT_PAGES = ['', 'login.asp', 'logoff.asp'];

export const featureForPage = (place: Place) =>
  catalog.find((f) => f.pages.some((page) => page.toLowerCase() === pageOf(place)));

export const HOME = 'https://www.hi-tier.de/';
/** Shows the home page itself instead of leading to the sign-in */
export const READ_HOME = `${HOME}#startseite`;

/** The home page links to the server that takes sign-ins at the moment. */
export function signInUrl(home: Document): string {
  const links = [...home.querySelectorAll('a[href]')].map((link) => parseUrl(link.getAttribute('href')!, HOME));
  const server = links.find((url) => url && /^https:\/\/www\d?\.hi-tier\.de$/.test(url.origin) && url.pathname === '/HitCom/');
  return new URL('/HitCom/login.asp', server ?? HOME).href;
}

/** Page that opens the new view again */
export const wayBack = (place: Place) => {
  if (pageOf(place) === 'pinlost.asp') return `${basePath(place)}login.asp`;
  return `${basePath(place)}menue.asp#/${(featureForPage(place)?.area ?? 'Heute').toLowerCase()}`;
};

/**
 * home: the public home page, which leads to the sign-in. login: the new sign-in appears, also when HI-Tier asks for the PIN after the session expired.
 * menu: the app appears here. classic: original page with a way back. none: the script shows nothing,
 * for example on help pages without a session.
 */
export function pageKind(place: Place, doc: Document): 'home' | 'login' | 'menu' | 'classic' | 'none' {
  if (place.pathname === '/' || place.pathname === '/default.htm') return 'home';
  const page = pageOf(place);
  if (doc.querySelector('[name=txtLogonPasswort]')) return 'login';
  if (page === 'pinlost.asp') return 'classic';
  if (SIGNED_OUT_PAGES.includes(page)) return 'none';
  if (!doc.querySelector('a[href*="logoff.asp" i]')) return 'none';
  return MENU_PAGES.includes(page) ? 'menu' : 'classic';
}
