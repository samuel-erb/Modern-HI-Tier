export const farben = {
  grund: '#F3F6F5',
  flaeche: '#FFFFFF',
  tinte: '#16241F',
  gedaempft: '#4A5A54',
  linie: '#CFD9D5',
  aktion: '#1F6B4A',
  gewaehlt: '#DDEBE4',
  inaktiv: '#5B6B65',
  marke: '#FFC91F',
  warnung: '#B3261E',
} as const;

export type Farbe = keyof typeof farben;

/** Erzeugt die CSS-Variablen, damit Farben nur an einer Stelle stehen. */
export const farbVariablen = Object.entries(farben)
  .map(([name, wert]) => `--${name}: ${wert};`)
  .join(' ');
