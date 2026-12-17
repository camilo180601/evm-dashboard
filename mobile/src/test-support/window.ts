import { Dimensions } from 'react-native';

const NARROW_WINDOW = { width: 390, height: 844, scale: 3, fontScale: 1 };
const MEDIUM_WINDOW = { width: 1024, height: 768, scale: 2, fontScale: 1 };
const WIDE_WINDOW = { width: 1280, height: 800, scale: 2, fontScale: 1 };

function setWindow(window: typeof NARROW_WINDOW) {
  Dimensions.set({ window, screen: window });
}

/** A phone: project picker and activity cards. */
export const setNarrowWindow = () => setWindow(NARROW_WINDOW);

/** A tablet or small laptop: project picker and activities table (D-036). */
export const setMediumWindow = () => setWindow(MEDIUM_WINDOW);

/** A desktop browser: sidebar and activities table. */
export const setWideWindow = () => setWindow(WIDE_WINDOW);
