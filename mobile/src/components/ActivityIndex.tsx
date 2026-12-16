import type { PerformanceIndex } from '@evm-dashboard/contracts';
import { StyleSheet, Text } from 'react-native';
import { colors, fontSize } from '../theme/tokens';
import type { PerformanceStatus } from '../theme/status-appearance';
import { StatusBadge } from './StatusBadge';

interface ActivityIndexProps {
  /** null while the indicators are being calculated. */
  index: PerformanceIndex<PerformanceStatus> | null;
  testID: string;
}

export function ActivityIndex({ index, testID }: Readonly<ActivityIndexProps>) {
  if (index === null) {
    return (
      <Text testID={testID} style={styles.calculating}>
        Calculando…
      </Text>
    );
  }
  return <StatusBadge index={index} testID={testID} />;
}

const styles = StyleSheet.create({
  calculating: { color: colors.muted, fontSize: fontSize.sm, fontStyle: 'italic' },
});
