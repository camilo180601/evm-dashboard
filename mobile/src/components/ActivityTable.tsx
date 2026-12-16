import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatMoney, formatPercent } from '../theme/formatters';
import { colors, fontSize, spacing } from '../theme/tokens';
import { ActivityActions, type ActivityActionsProps } from './ActivityActions';
import { ActivityIndex } from './ActivityIndex';
import type { ActivityRow } from './activity-rows';

export interface ActivityViewProps extends ActivityActionsProps {
  rows: ActivityRow[];
  /** false when the indicators are unavailable: the CPI and SPI columns are left out. */
  showIndicators: boolean;
}

const COLUMN_WIDTH = { name: 200, amount: 110, percent: 90, index: 210, actions: 190 } as const;

/** Wide screens: one row per activity, scrolling sideways if the columns do not fit. */
export function ActivityTable({
  rows,
  showIndicators,
  onEdit,
  onDelete,
}: Readonly<ActivityViewProps>) {
  return (
    <ScrollView horizontal>
      <View>
        <View style={[styles.row, styles.headerRow]}>
          <HeaderCell width={COLUMN_WIDTH.name} label="Actividad" />
          <HeaderCell width={COLUMN_WIDTH.amount} label="BAC" numeric />
          <HeaderCell width={COLUMN_WIDTH.percent} label="% plan." numeric />
          <HeaderCell width={COLUMN_WIDTH.percent} label="% real" numeric />
          <HeaderCell width={COLUMN_WIDTH.amount} label="AC" numeric />
          {showIndicators ? (
            <>
              <HeaderCell width={COLUMN_WIDTH.index} label="CPI (costo)" />
              <HeaderCell width={COLUMN_WIDTH.index} label="SPI (cronograma)" />
            </>
          ) : null}
          <View style={{ width: COLUMN_WIDTH.actions }} />
        </View>
        {rows.map(({ activity, indicators }) => (
          <View key={activity.id} testID={`activity-${activity.id}`} style={styles.row}>
            <Text style={[styles.cell, styles.name, { width: COLUMN_WIDTH.name }]}>
              {activity.name}
            </Text>
            <NumberCell
              width={COLUMN_WIDTH.amount}
              text={formatMoney(activity.budgetAtCompletion)}
            />
            <NumberCell
              width={COLUMN_WIDTH.percent}
              text={formatPercent(activity.plannedPercent)}
            />
            <NumberCell width={COLUMN_WIDTH.percent} text={formatPercent(activity.actualPercent)} />
            <NumberCell width={COLUMN_WIDTH.amount} text={formatMoney(activity.actualCost)} />
            {showIndicators ? (
              <>
                <View style={[styles.cell, { width: COLUMN_WIDTH.index }]}>
                  <ActivityIndex
                    index={indicators?.costPerformanceIndex ?? null}
                    testID={`cpi-${activity.id}`}
                  />
                </View>
                <View style={[styles.cell, { width: COLUMN_WIDTH.index }]}>
                  <ActivityIndex
                    index={indicators?.schedulePerformanceIndex ?? null}
                    testID={`spi-${activity.id}`}
                  />
                </View>
              </>
            ) : null}
            <View style={[styles.cell, { width: COLUMN_WIDTH.actions }]}>
              <ActivityActions activity={activity} onEdit={onEdit} onDelete={onDelete} />
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );
}

function HeaderCell({
  width,
  label,
  numeric = false,
}: Readonly<{ width: number; label: string; numeric?: boolean }>) {
  return (
    <Text style={[styles.cell, styles.header, numeric && styles.numeric, { width }]}>{label}</Text>
  );
}

function NumberCell({ width, text }: Readonly<{ width: number; text: string }>) {
  return <Text style={[styles.cell, styles.value, styles.numeric, { width }]}>{text}</Text>;
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
  },
  headerRow: { borderBottomWidth: 2 },
  cell: { paddingHorizontal: spacing.sm, paddingVertical: spacing.md },
  header: { color: colors.muted, fontSize: fontSize.sm, fontWeight: '700' },
  name: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  value: { color: colors.text, fontSize: fontSize.md },
  numeric: { textAlign: 'right' },
});
