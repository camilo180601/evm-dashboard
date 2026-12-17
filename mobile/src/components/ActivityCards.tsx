import { StyleSheet, Text, View } from 'react-native';
import { formatMoney, formatPercent } from '../theme/formatters';
import { colors, fontSize, radius, spacing } from '../theme/tokens';
import { ActivityActions, type ActivityActionsProps } from './ActivityActions';
import { INDICATOR_COLUMNS } from './activity-columns';
import type { ActivityRow } from './activity-rows';
import { IndicatorCell } from './IndicatorCell';

export interface ActivityCardsProps extends ActivityActionsProps {
  rows: ActivityRow[];
  /** false when the indicators are unavailable: the cards show only the inputs. */
  showIndicators: boolean;
}

/** Three indicators per line on a phone, so the eight fit in a compact grid (D-032). */
const INDICATOR_BASIS = '30%';

/** Narrow screens: one card per activity with its inputs and its eight indicators. */
export function ActivityCards({
  rows,
  showIndicators,
  onEdit,
  onDelete,
}: Readonly<ActivityCardsProps>) {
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
          {showIndicators ? <CardIndicators activity={activity} indicators={indicators} /> : null}
          <ActivityActions activity={activity} onEdit={onEdit} onDelete={onDelete} />
        </View>
      ))}
    </View>
  );
}

function CardIndicators({ activity, indicators }: Readonly<ActivityRow>) {
  if (indicators === null) {
    return (
      <Text testID={`indicators-${activity.id}`} style={styles.calculating}>
        Calculando…
      </Text>
    );
  }
  return (
    <View style={styles.grid}>
      {INDICATOR_COLUMNS.map((column) => (
        <View
          key={column.abbreviation}
          testID={`indicator-${column.abbreviation}-${activity.id}`}
          style={styles.indicator}
        >
          <Text style={styles.caption} accessibilityLabel={column.name}>
            {column.abbreviation}
          </Text>
          <IndicatorCell
            column={column}
            activity={activity}
            indicators={indicators}
            compact={false}
          />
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
  calculating: { color: colors.muted, fontSize: fontSize.sm, fontStyle: 'italic' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  indicator: { flexBasis: INDICATOR_BASIS, flexGrow: 1, gap: spacing.xxs },
  caption: { color: colors.muted, fontSize: fontSize.sm, fontWeight: '600' },
});
