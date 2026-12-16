import type { PerformanceIndex } from '@evm-dashboard/contracts';
import { StyleSheet, Text, View } from 'react-native';
import { formatIndex } from '../theme/formatters';
import { appearanceOf, describeReason, type PerformanceStatus } from '../theme/status-appearance';
import { fontSize, radius, spacing } from '../theme/tokens';

interface StatusCardProps {
  title: string;
  abbreviation: string;
  formula: string;
  /** CPI or SPI of the project, exactly as the API returns it. */
  index: PerformanceIndex<PerformanceStatus>;
  testID: string;
}

const CARD_MIN_WIDTH = 240;

/**
 * The verdict of the project on one axis, large enough to read at a glance. Its look comes only
 * from the status of the API, never from the value (D-006).
 */
export function StatusCard({
  title,
  abbreviation,
  formula,
  index,
  testID,
}: Readonly<StatusCardProps>) {
  const appearance = appearanceOf(index.status);
  const value =
    index.value === null
      ? `${abbreviation}: sin valor`
      : `${abbreviation} ${formatIndex(index.value)}`;
  const reason = index.reason === null ? null : describeReason(index.reason);

  return (
    <View
      testID={testID}
      accessible
      accessibilityLabel={[title, index.label, value, reason].filter(Boolean).join(', ')}
      style={[
        styles.card,
        {
          backgroundColor: appearance.background,
          borderColor: appearance.color,
          borderStyle: appearance.borderStyle,
        },
      ]}
    >
      <Text style={[styles.title, { color: appearance.color }]}>{title.toUpperCase()}</Text>
      <Text style={[styles.verdict, { color: appearance.color }]}>
        {appearance.icon} {index.label}
      </Text>
      <Text style={[styles.value, { color: appearance.color }]}>
        {value} <Text style={styles.formula}>({formula})</Text>
      </Text>
      {reason === null ? null : (
        <Text style={[styles.reason, { color: appearance.color }]}>{reason}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.md,
    borderWidth: 2,
    flexBasis: CARD_MIN_WIDTH,
    flexGrow: 1,
    gap: spacing.xs,
    padding: spacing.lg,
  },
  title: { fontSize: fontSize.sm, fontWeight: '700', letterSpacing: 1 },
  verdict: { fontSize: fontSize.display, fontWeight: '800' },
  value: { fontSize: fontSize.lg, fontWeight: '600' },
  formula: { fontSize: fontSize.sm, fontWeight: '400' },
  reason: { fontSize: fontSize.md },
});
