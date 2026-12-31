import { type Feature, catalog } from '../catalog/catalog';

type Place = Pick<Location, 'origin' | 'pathname'>;

/** The live system is at /HitCom/, the public test database at /HitTest/. */
export const isTestSystem = (place: Place) => /^\/HitTest\//i.test(place.pathname);
export const basePath = (place: Place) => (isTestSystem(place) ? '/HitTest/' : '/HitCom/');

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

/** File name relative to the reporting program, for example "hilfe/faq.asp". */
const pageOf = (place: Place) => place.pathname.slice(basePath(place).length).toLowerCase();

const MENU_PAGES = catalog.find((f) => f.id === 'menus')!.pages;
const SIGNED_OUT_PAGES = ['', 'login.asp', 'pinlost.asp', 'logoff.asp'];

export const featureForPage = (place: Place) =>
  catalog.find((f) => f.pages.some((page) => page.toLowerCase() === pageOf(place)));

/**
 * menu: the app appears here. classic: original page with a way back. none: the script shows nothing,
 * for example before sign-in or after the session expired.
 */
export function pageKind(place: Place, doc: Document): 'menu' | 'classic' | 'none' {
  const page = pageOf(place);
  if (SIGNED_OUT_PAGES.includes(page) || doc.querySelector('[name=txtLogonPasswort]')) return 'none';
  if (!doc.querySelector('a[href*="logoff.asp" i]')) return 'none';
  return MENU_PAGES.includes(page) ? 'menu' : 'classic';
}
