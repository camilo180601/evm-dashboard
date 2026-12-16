import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, radius, spacing } from '../theme/tokens';
import type { Metric } from './project-metrics';

const METRIC_MIN_WIDTH = 150;

/** The figures behind the verdict. No color: only CPI and SPI have a status in the API (D-006). */
export function MetricGrid({ metrics }: Readonly<{ metrics: Metric[] }>) {
  return (
    <View style={styles.grid}>
      {metrics.map(({ abbreviation, name, formula, value, reason }) => (
        <View
          key={abbreviation}
          testID={`metric-${abbreviation}`}
          accessible
          accessibilityLabel={[`${abbreviation}, ${name}`, value, reason]
            .filter(Boolean)
            .join(', ')}
          style={styles.metric}
        >
          <Text style={styles.abbreviation}>
            {abbreviation} <Text style={styles.name}>{name}</Text>
          </Text>
          <Text style={styles.value}>{value}</Text>
          {reason === null ? null : <Text style={styles.note}>{reason}</Text>}
          {formula === null ? null : <Text style={styles.note}>{formula}</Text>}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  metric: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.sm,
    borderWidth: 1,
    flexBasis: METRIC_MIN_WIDTH,
    flexGrow: 1,
    gap: spacing.xxs,
    padding: spacing.md,
  },
  abbreviation: { color: colors.text, fontSize: fontSize.sm, fontWeight: '700' },
  name: { color: colors.muted, fontWeight: '400' },
  value: { color: colors.text, fontSize: fontSize.xl, fontWeight: '700' },
  note: { color: colors.muted, fontSize: fontSize.sm },
});
