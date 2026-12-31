import atkinson from '@fontsource-variable/atkinson-hyperlegible-next/files/atkinson-hyperlegible-next-latin-wght-normal.woff2?inline';
import barlow600 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2?inline';
import barlow700 from '@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2?inline';

const SCHRIFTEN = [
  ['HI Atkinson', atkinson, '200 800'],
  ['HI Barlow', barlow600, '600'],
  ['HI Barlow', barlow700, '700'],
] as const;

/**
 * Lädt die eingebauten Schriften aus dem Speicher statt über eine Adresse,
 * weil die CSP von HI-Tier Schriften aus data:-Adressen sperrt.
 * Schlägt es fehl, greifen die Systemschriften aus dem CSS.
 */
export async function ladeSchriften(): Promise<void> {
  await Promise.all(
    SCHRIFTEN.map(async ([name, dataUrl, weight]) => {
      const bytes = Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (z) => z.charCodeAt(0));
      const schrift = await new FontFace(name, bytes.buffer, { weight }).load();
      document.fonts.add(schrift);
    }),
  );
}
