// Colors for the app's interface (menus, buttons, HUD) in dark and light mode.
// The game scene itself uses the theme's own colors (see game/themes.ts).

export type Palette = {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textDim: string;
  accent: string;
  onAccent: string;
};

export const PALETTES: { dark: Palette; light: Palette } = {
  dark: {
    background: '#111118',
    surface: '#1C1C26',
    surfaceAlt: '#272734',
    border: '#34344A',
    text: '#F2F2F6',
    textDim: '#9C9CAE',
    accent: '#FF9F43',
    onAccent: '#1A1208',
  },
  light: {
    background: '#F6F4EF',
    surface: '#FFFFFF',
    surfaceAlt: '#ECE8E0',
    border: '#DDD7CC',
    text: '#1D1D24',
    textDim: '#6B6B78',
    accent: '#F07F1A',
    onAccent: '#FFFFFF',
  },
};
