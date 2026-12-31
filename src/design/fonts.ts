import atkinson from '@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?inline';
import barlow600 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2?inline';
import barlow700 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2?inline';

const FONTS = [
  ['HI Atkinson', atkinson, '200 800'],
  ['HI Barlow', barlow600, '600'],
  ['HI Barlow', barlow700, '700'],
] as const;

/**
 * Loads the embedded fonts from memory instead of a URL,
 * because the CSP of HI-Tier blocks fonts from data: URLs.
 * If it fails, the system fonts from the CSS apply.
 */
export async function loadFonts(): Promise<void> {
  await Promise.all(
    FONTS.map(async ([name, dataUrl, weight]) => {
      const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (z) => z.charCodeAt(0));
      const font = await new FontFace(name, bytes.buffer, { weight }).load();
      document.fonts.add(font);
    }),
  );
}
