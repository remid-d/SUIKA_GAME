// Colors for the app's interface (menus, buttons, HUD) in dark and light mode.
// Style: bright candy colors, thick dark "ink" outlines, cartoon stickers.
// The game scene itself uses the theme's own colors (see game/themes.ts).

export type Palette = {
  background: string;
  surface: string;
  surfaceAlt: string;
  /** Outline color of every card and button (the cartoon "ink"). */
  border: string;
  text: string;
  textDim: string;
  accent: string;
  onAccent: string;
  /** Big cartoon headings and scores drawn on the background. */
  heading: string;
};

/** Bright colors for buttons, cards and title letters. Text on them is always INK. */
export const CANDY = {
  yellow: '#FFD23F',
  pink: '#FF6FB5',
  blue: '#4CC9FF',
  green: '#7EE36B',
  orange: '#FF9A3C',
  purple: '#B98CFF',
  red: '#FF5A5F',
};
export const CANDY_LIST = [CANDY.yellow, CANDY.pink, CANDY.blue, CANDY.green, CANDY.orange, CANDY.purple];

/** Dark outline and text color on candy colors. */
export const INK = '#1E1233';

export const PALETTES: { dark: Palette; light: Palette } = {
  dark: {
    background: '#2A1B4E',
    surface: '#3F2B70',
    surfaceAlt: '#53398F',
    border: INK,
    text: '#FFFFFF',
    textDim: '#CDBDF2',
    accent: CANDY.yellow,
    onAccent: INK,
    heading: '#FFFFFF',
  },
  light: {
    background: '#FFF1D6',
    surface: '#FFFFFF',
    surfaceAlt: '#FFE3A8',
    border: INK,
    text: INK,
    textDim: '#7A6690',
    accent: CANDY.pink,
    onAccent: INK,
    heading: '#9B5CFF',
  },
};
