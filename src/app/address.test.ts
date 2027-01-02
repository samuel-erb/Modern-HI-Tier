import { expect, test } from 'vitest';
import { catalog } from '../catalog/catalog';
import { pageNames } from '../catalog/pageNames';
import { cameFromHiTier, classicUrl, pageKind, signInUrl, wayBack } from './address';
import { searchFeatures } from './searchFeatures';

const place = (pathname: string) => ({ origin: 'https://www3.hi-tier.de', pathname });
const feature = (id: string) => catalog.find((f) => f.id === id)!;
const page = (html: string) => new DOMParser().parseFromString(html, 'text/html');
const signedIn = page('<a href="logoff.asp?x=1">Abmelden</a>');

test('builds URLs for live and test system', () => {
  expect(classicUrl('bestreg.asp', feature('herd'), place('/HitCom/menue.asp'))).toEqual({ href: '/HitCom/bestreg.asp', external: false });
  expect(classicUrl('bestreg.asp', feature('herd'), place('/HitTest/hilfe/faq.asp')).href).toBe('/HitTest/bestreg.asp');
});

test('passes on the legacy submenu parameters', () => {
  const menu = place('/HitCom/menue.asp');
  expect(classicUrl('tam_halt.asp', feature('tam-usage-type'), menu).href).toBe('/HitCom/tam_halt.asp?M=TAM&TAM_GRP=1');
  expect(classicUrl('xxxbsta.asp', feature('farm-status'), menu).href).toBe('/HitCom/xxxbsta.asp?M=GES');
});

test('opens pages without a way back in a new tab', () => {
  expect(classicUrl('../rs-adress.html', feature('authority-addresses'), place('/HitCom/menue.asp'))).toEqual({ href: '/rs-adress.html', external: true });
});

test('detects where the app may appear', () => {
  expect(pageKind(place('/HitCom/menue.asp'), signedIn)).toBe('menu');
  expect(pageKind(place('/HitCom/bestreg.asp'), signedIn)).toBe('classic');
  expect(pageKind(place('/HitCom/login.asp'), signedIn)).toBe('none');
  expect(pageKind(place('/HitCom/bestreg.asp'), page('<input name="txtLogonPasswort">'))).toBe('login');
  expect(pageKind(place('/HitCom/pinlost.asp'), page(''))).toBe('classic');
  expect(pageKind(place('/HitCom/hilfe/faq.asp'), page('<p>public</p>'))).toBe('none');
});

test('the home page leads to the server of its own sign-in link', () => {
  expect(pageKind(place('/'), page(''))).toBe('home');
  const links = (...hrefs: string[]) => page(hrefs.map((href) => `<a href="${href}">x</a>`).join(''));
  expect(signInUrl(links('info.html', 'https://www4.hi-tier.de/HitCom3/', 'https://www4.hi-tier.de/HitCom/'))).toBe('https://www4.hi-tier.de/HitCom/login.asp');
  // Never anywhere else, because the PIN is entered there.
  for (const other of ['https://example.org/HitCom/', 'http://www4.hi-tier.de/HitCom/', 'https://www4.hi-tier.de.example.org/HitCom/']) {
    expect(signInUrl(links(other))).toBe('https://www.hi-tier.de/HitCom/login.asp');
  }
});

test('recognizes visitors from HI-Tier', () => {
  expect(cameFromHiTier('https://www4.hi-tier.de/HitCom/login.asp')).toBe(true);
  for (const referrer of ['', 'https://www.google.com/', 'https://www.hi-tier.de.example.org/']) expect(cameFromHiTier(referrer)).toBe(false);
});

test('leads back to the matching area', () => {
  expect(wayBack(place('/HitCom/bestreg.asp'))).toBe('/HitCom/menue.asp#/tiere');
  expect(wayBack(place('/HitTest/pinlost.asp'))).toBe('/HitTest/login.asp');
});

test('every subpage has a unique name', () => {
  const subPages = catalog.filter((f) => f.id !== 'menus').flatMap((f) => f.pages.slice(1));
  expect(subPages.filter((s) => !pageNames[s])).toEqual([]);
  expect(Object.keys(pageNames).filter((s) => !subPages.includes(s))).toEqual([]);
  expect(new Set(Object.values(pageNames)).size).toBe(Object.keys(pageNames).length);
});

test.each([
  ['Bestandsregister', 'herd'],
  ['Einzeltier', 'animal'],
  ['nachpragen', 'ear-tag-replacement'],
  ['VVVO', 'issues'],
  ['Geburt', 'birth'],
  ['umbuchen', 'movement'],
])('search for %s finds %s first', (query, id) => {
  expect(searchFeatures(query)[0]?.id).toBe(id);
});

test('empty search returns nothing', () => {
  expect(searchFeatures('  ')).toEqual([]);
});
