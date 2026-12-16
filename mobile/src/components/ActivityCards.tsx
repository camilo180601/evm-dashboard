import { StyleSheet, Text, View } from 'react-native';
import { formatMoney, formatPercent } from '../theme/formatters';
import { colors, fontSize, radius, spacing } from '../theme/tokens';
import { ActivityActions } from './ActivityActions';
import { ActivityIndex } from './ActivityIndex';
import type { ActivityViewProps } from './ActivityTable';

/** Narrow screens: one card per activity with the same data as a row of the table. */
export function ActivityCards({
  rows,
  showIndicators,
  onEdit,
  onDelete,
}: Readonly<ActivityViewProps>) {
  return (
    <View style={styles.list}>
      {rows.map(({ activity, indicators }) => (
        <View key={activity.id} testID={`activity-${activity.id}`} style={styles.card}>
          <Text style={styles.name}>{activity.name}</Text>
          <Text style={styles.inputs}>
            BAC {formatMoney(activity.budgetAtCompletion)} · Plan{' '}
            {formatPercent(activity.plannedPercent)} · Real {formatPercent(activity.actualPercent)}{' '}
            · AC {formatMoney(activity.actualCost)}
          </Text>
          {showIndicators ? (
            <View style={styles.indices}>
              <View style={styles.index}>
                <Text style={styles.caption}>CPI (costo)</Text>
                <ActivityIndex
                  index={indicators?.costPerformanceIndex ?? null}
                  testID={`cpi-${activity.id}`}
                />
              </View>
              <View style={styles.index}>
                <Text style={styles.caption}>SPI (cronograma)</Text>
                <ActivityIndex
                  index={indicators?.schedulePerformanceIndex ?? null}
                  testID={`spi-${activity.id}`}
                />
              </View>
            </View>
          ) : null}
          <ActivityActions activity={activity} onEdit={onEdit} onDelete={onDelete} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: radius.md,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.lg,
  },
  name: { color: colors.text, fontSize: fontSize.lg, fontWeight: '700' },
  inputs: { color: colors.text, fontSize: fontSize.md },
  indices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  index: { gap: spacing.xs },
  caption: { color: colors.muted, fontSize: fontSize.sm, fontWeight: '600' },
});
