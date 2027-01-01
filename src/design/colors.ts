export const colors = {
  background: '#F3F6F5',
  surface: '#FFFFFF',
  ink: '#16241F',
  muted: '#4A5A54',
  line: '#CFD9D5',
  action: '#1F6B4A',
  selected: '#DDEBE4',
  disabled: '#5B6B65',
  tag: '#FFC91F',
  danger: '#B3261E',
} as const;

export type Color = keyof typeof colors;

/** The ear tag keeps its own colors, it shows a real thing. */
export const darkColors: Record<Color, string> = {
  background: '#111C18',
  surface: '#1B2A25',
  ink: '#EAF1EE',
  muted: '#A9BAB3',
  line: '#37493F',
  action: '#7CCBA2',
  selected: '#234034',
  disabled: '#93A59E',
  tag: '#FFC91F',
  danger: '#FF9C93',
};

/** Generates the CSS variables, so colors are defined in one place only. */
const variables = (palette: Record<Color, string>) =>
  Object.entries(palette)
    .map(([name, value]) => `--${name}: ${value};`)
    .join(' ');

const light = `color-scheme: light; ${variables(colors)}`;
const dark = `color-scheme: dark; ${variables(darkColors)}`;

export const colorRules = `.app { ${light} }
.app[data-appearance='dark'] { ${dark} }
@media (prefers-color-scheme: dark) { .app[data-appearance='auto'] { ${dark} } }`;
