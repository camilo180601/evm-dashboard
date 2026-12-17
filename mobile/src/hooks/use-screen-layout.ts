import { useWindowDimensions } from 'react-native';
import { layout } from '../theme/tokens';

export interface ScreenLayout {
  /** The project list as a sidebar next to the dashboard; otherwise a picker on top (D-026). */
  sidebar: boolean;
  /** The activities as a table with two views; otherwise as cards (D-032). */
  table: boolean;
}

/** The sidebar needs more width than the table, so the table gets the whole screen first (D-036). */
export function useScreenLayout(): ScreenLayout {
  const { width } = useWindowDimensions();
  return { sidebar: width >= layout.sidebarMinWidth, table: width >= layout.tableMinWidth };
}
