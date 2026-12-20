// Each theme is pure data: 11 tiers (smallest → largest) plus scene colors
// for dark and light mode. Gameplay is identical across themes.

export type ThemeId = 'space' | 'ocean' | 'gems' | 'animals' | 'sports' | 'fruits' | 'monkeys' | 'mimi' | 'manhattan';

export type TierStyle = { name: string; color: string };

export type Scene = {
  background: string;
  container: string; // inside of the jar
  wall: string;
};

export type Theme = {
  id: ThemeId;
  label: string;
  scenes: { dark: Scene; light: Scene };
  tiers: TierStyle[];
};

const t = (name: string, color: string): TierStyle => ({ name, color });
const s = (background: string, container: string, wall: string): Scene => ({ background, container, wall });

export const THEMES: Record<ThemeId, Theme> = {
  space: {
    id: 'space',
    label: 'Space',
    scenes: { dark: s('#0B1026', '#141B3D', '#5A6BC4'), light: s('#DDE3FF', '#C4CCF5', '#4A5AB0') },
    tiers: [
      t('Asteroid', '#8A8F98'),
      t('Moon', '#D9D9D9'),
      t('Mercury', '#B5A48F'),
      t('Mars', '#D2553A'),
      t('Venus', '#E8C27A'),
      t('Earth', '#3A86D9'),
      t('Neptune', '#3F5BD9'),
      t('Uranus', '#7FD8E0'),
      t('Saturn', '#E3C98A'),
      t('Jupiter', '#D69A5E'),
      t('Sun', '#FFC83D'),
    ],
  },
  ocean: {
    id: 'ocean',
    label: 'Ocean',
    scenes: { dark: s('#04314A', '#0A4F70', '#7FD3F0'), light: s('#D4F1FA', '#AEE3F2', '#2E8CB3') },
    tiers: [
      t('Plankton', '#B7F0C4'),
      t('Shrimp', '#FF9E80'),
      t('Clownfish', '#FF7A1A'),
      t('Crab', '#E0412F'),
      t('Jellyfish', '#E59CF2'),
      t('Pufferfish', '#F5D547'),
      t('Octopus', '#B4507A'),
      t('Turtle', '#5FA55A'),
      t('Dolphin', '#8FB3C9'),
      t('Shark', '#5E7385'),
      t('Whale', '#2E5E9E'),
    ],
  },
  gems: {
    id: 'gems',
    label: 'Gems',
    scenes: { dark: s('#1B1426', '#2A2038', '#C9A9FF'), light: s('#F1EAFB', '#E0D3F5', '#8C63D9') },
    tiers: [
      t('Quartz', '#EDE7F6'),
      t('Amethyst', '#9B59D0'),
      t('Topaz', '#F2A541'),
      t('Citrine', '#F7DC4A'),
      t('Peridot', '#A6D84A'),
      t('Emerald', '#1FAE6B'),
      t('Aquamarine', '#5FE0D0'),
      t('Sapphire', '#2552C9'),
      t('Ruby', '#D81E4A'),
      t('Opal', '#F4C6E0'),
      t('Diamond', '#D6F6FF'),
    ],
  },
  animals: {
    id: 'animals',
    label: 'Animals',
    scenes: { dark: s('#2A2018', '#3A2C20', '#C9935A'), light: s('#FFF4E0', '#FFE7C2', '#B07A45') },
    tiers: [
      t('Mouse', '#B8B8C0'),
      t('Hamster', '#F2B872'),
      t('Rabbit', '#F4EDE4'),
      t('Cat', '#F29E4C'),
      t('Fox', '#E3642B'),
      t('Dog', '#C08A5B'),
      t('Panda', '#FFFFFF'),
      t('Lion', '#E8B33C'),
      t('Bear', '#7A4E2D'),
      t('Hippo', '#9C8FB0'),
      t('Elephant', '#8E9AA6'),
    ],
  },
  sports: {
    id: 'sports',
    label: 'Sports',
    scenes: { dark: s('#0F2E1B', '#174A2A', '#E8E8E8'), light: s('#E3F4E6', '#C7E8CD', '#2E7D47') },
    tiers: [
      t('Ping-pong ball', '#FFFFFF'),
      t('Golf ball', '#F0F0F0'),
      t('Pool ball', '#E0B52A'),
      t('Tennis ball', '#D7F23C'),
      t('Baseball', '#F7F3EA'),
      t('Softball', '#F2E94E'),
      t('Volleyball', '#3C6FD9'),
      t('Soccer ball', '#FAFAFA'),
      t('Basketball', '#E8742A'),
      t('Beach ball', '#F04E5E'),
      t('Exercise ball', '#8A4FD9'),
    ],
  },
  fruits: {
    id: 'fruits',
    label: 'Fruits',
    scenes: { dark: s('#1F2A14', '#2C3B1D', '#E8A33C'), light: s('#FFF6E0', '#FFE9C2', '#D9822B') },
    // Cut fruits (lime, kiwi, grapefruit): the tier color is the rind, the flesh is drawn in decor.ts.
    tiers: [
      t('Blueberry', '#4A5BD9'),
      t('Raspberry', '#E0336B'),
      t('Lime', '#4E9A2A'),
      t('Kiwi', '#8A6A3F'),
      t('Lemon', '#F7E04A'),
      t('Plum', '#7B3F8C'),
      t('Orange', '#FF9A1F'),
      t('Pomegranate', '#C62839'),
      t('Grapefruit', '#F2B24C'),
      t('Coconut', '#7A5230'),
      t('Pumpkin', '#F07A1A'),
    ],
  },
  monkeys: {
    id: 'monkeys',
    label: 'Monkeys',
    scenes: { dark: s('#132A17', '#1C3D21', '#8BC34A'), light: s('#EEF7DC', '#DCEFC0', '#5E8F2E') },
    tiers: [
      t('Marmoset', '#C9B08F'),
      t('Tamarin', '#D2602F'),
      t('Squirrel Monkey', '#E3C04A'),
      t('Lemur', '#D9B48A'),
      t('Capuchin', '#9C7650'),
      t('Macaque', '#B08A5E'),
      t('Gibbon', '#6E655B'),
      t('Mandrill', '#3F6E9E'),
      t('Chimpanzee', '#4A3528'),
      t('Orangutan', '#D9622A'),
      t('Gorilla', '#2E2E33'),
    ],
  },
  mimi: {
    id: 'mimi',
    label: 'Mimi boy',
    scenes: { dark: s('#2A1A12', '#3D271B', '#F08A3C'), light: s('#FFF1E3', '#FFE0C2', '#D9692A') },
    tiers: [
      t('Chill Mimi', '#E08A3A'),
      t('Shades Mimi', '#6B5A3A'),
      t('Ninja Mimi', '#3A3D45'),
      t('Curly Mimi', '#E3D6C2'),
      t('Kiss Mimi', '#3F5E9E'),
      t('Sunset Mimi', '#E8892E'),
      t('Mountain Mimi', '#6FA6D9'),
      t('Golden Mimi', '#F07A1A'),
      t('Serious Mimi', '#7A6E66'),
      t('Tongue Mimi', '#E9E4DA'),
      t('Cassoulet Mimi', '#C9A15A'),
    ],
  },
  manhattan: {
    id: 'manhattan',
    label: 'Manhattan',
    scenes: { dark: s('#1E1A14', '#2E271D', '#C9A26B'), light: s('#F7F0E4', '#EADDC6', '#8A6A3F') },
    tiers: [
      t('Puzzle Nap', '#8B6B4A'),
      t('Grass Lounge', '#5E9A3A'),
      t('Deck Chair', '#9A8C78'),
      t('Big Yawn', '#B89470'),
      t('Red Throne', '#C8323A'),
      t('Table Sprawl', '#D9A85A'),
      t('Blep', '#C9B08F'),
      t('Couch King', '#5A5F6B'),
      t('Lawn Stroll', '#6FAF3F'),
      t('Sun Nap', '#B8653A'),
      t('Blanket Burrito', '#E9E1D0'),
    ],
  },
};

export const THEME_LIST: Theme[] = Object.values(THEMES);

export const sceneFor = (theme: Theme, dark: boolean): Scene => (dark ? theme.scenes.dark : theme.scenes.light);
