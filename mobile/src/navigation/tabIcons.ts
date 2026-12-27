import { Ionicons } from '@expo/vector-icons';
import type { NativeBottomTabIcon } from '@react-navigation/bottom-tabs/unstable';
import type { TabParamList } from './types';

/** Icon size in points. iOS draws SF Symbols at a fixed, larger size, so we render our own. */
export const TAB_ICON_SIZE = 21;
export const TAB_LABEL_SIZE = 9;

export type TabIcons = Record<keyof TabParamList, [selected: NativeBottomTabIcon, normal: NativeBottomTabIcon]>;

const IONICONS: Record<keyof TabParamList, [keyof typeof Ionicons.glyphMap, keyof typeof Ionicons.glyphMap]> = {
  HomeTab: ['home', 'home-outline'],
  ExercisesTab: ['barbell', 'barbell-outline'],
  WorkoutTab: ['fitness', 'fitness-outline'],
  ProgressTab: ['stats-chart', 'stats-chart-outline'],
  ProfileTab: ['person-circle', 'person-circle-outline'],
};

/** Used if rendering the icons fails for any reason. */
export const SF_SYMBOL_ICONS: TabIcons = {
  HomeTab: [
    { type: 'sfSymbol', name: 'house.fill' },
    { type: 'sfSymbol', name: 'house' },
  ],
  ExercisesTab: [
    { type: 'sfSymbol', name: 'dumbbell.fill' },
    { type: 'sfSymbol', name: 'dumbbell' },
  ],
  WorkoutTab: [
    { type: 'sfSymbol', name: 'figure.strengthtraining.traditional' },
    { type: 'sfSymbol', name: 'figure.strengthtraining.traditional' },
  ],
  ProgressTab: [
    { type: 'sfSymbol', name: 'chart.bar.fill' },
    { type: 'sfSymbol', name: 'chart.bar' },
  ],
  ProfileTab: [
    { type: 'sfSymbol', name: 'person.crop.circle.fill' },
    { type: 'sfSymbol', name: 'person.crop.circle' },
  ],
};

async function render(name: keyof typeof Ionicons.glyphMap): Promise<NativeBottomTabIcon> {
  // Colour doesn't matter: the tab bar tints the image with the active/inactive colour.
  const source = await Ionicons.getImageSource(name, TAB_ICON_SIZE, '#000000');
  if (!source) throw new Error(`Could not render tab icon ${name}`);
  return { type: 'image', source, tinted: true };
}

async function loadTabIcons(): Promise<TabIcons> {
  try {
    const entries = await Promise.all(
      (Object.keys(IONICONS) as (keyof TabParamList)[]).map(async (tab) => {
        const [selected, normal] = await Promise.all(IONICONS[tab].map(render));
        return [tab, [selected, normal]] as const;
      }),
    );
    return Object.fromEntries(entries) as TabIcons;
  } catch {
    return SF_SYMBOL_ICONS;
  }
}

/** Started once at import time so the icons are ready by the time the tabs first render. */
export const tabIconsPromise = loadTabIcons();
