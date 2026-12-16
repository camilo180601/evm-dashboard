import { useWindowDimensions } from 'react-native';
import { layout } from '../theme/tokens';

/** Wide screens get the sidebar and the activities table; narrow ones the picker and cards (D-026). */
export function useWideLayout(): boolean {
  return useWindowDimensions().width >= layout.wideMinWidth;
}
