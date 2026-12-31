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

/** Generates the CSS variables, so colors are defined in one place only. */
export const colorVariables = Object.entries(colors)
  .map(([name, value]) => `--${name}: ${value};`)
  .join(' ');
