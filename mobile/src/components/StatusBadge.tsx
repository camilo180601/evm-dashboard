import type { PerformanceIndex } from '@evm-dashboard/contracts';
import { StyleSheet, Text, View } from 'react-native';
import { formatIndex } from '../theme/formatters';
import { fontSize, radius, spacing } from '../theme/tokens';
import { appearanceOf, type PerformanceStatus } from '../theme/status-appearance';

interface StatusBadgeProps {
  /** CPI or SPI exactly as the API returns it. */
  index: PerformanceIndex<PerformanceStatus>;
  /** The small font of the activities table (D-036). */
  compact?: boolean;
  testID?: string;
}

/**
 * Shows the status of CPI or SPI with the label of the API. The look depends only on the
 * status (D-006); the value, when there is one, is shown but never interpreted.
 */
export function StatusBadge({ index, compact = false, testID }: Readonly<StatusBadgeProps>) {
  const appearance = appearanceOf(index.status);
  const value = index.value === null ? null : formatIndex(index.value);
  const reason = index.reasonLabel;
  const accessibilityLabel = [value, index.label, reason].filter(Boolean).join(', ');

  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.badge,
        {
          backgroundColor: appearance.background,
          borderColor: appearance.color,
          borderStyle: appearance.borderStyle,
        },
      ]}
    >
      <Text style={[styles.main, compact && styles.compact, { color: appearance.color }]}>
        {appearance.icon} {value === null ? index.label : `${value} · ${index.label}`}
      </Text>
      {reason === null ? null : (
        <Text style={[styles.reason, { color: appearance.color }]}>{reason}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.sm,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  main: { fontSize: fontSize.md, fontWeight: '600' },
  compact: { fontSize: fontSize.sm },
  reason: { fontSize: fontSize.sm, marginTop: spacing.xxs },
});
