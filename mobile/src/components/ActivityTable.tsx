import { StyleSheet, Text, View } from 'react-native';
import { colors, fontSize, spacing } from '../theme/tokens';
import { ActivityActions, type ActivityActionsProps } from './ActivityActions';
import {
  ActivityTableView,
  INDICATOR_COLUMNS,
  INDICATORS_FLEX,
  INPUT_COLUMNS,
  NAME_FLEX,
} from './activity-columns';
import type { ActivityRow } from './activity-rows';
import { IndicatorCell } from './IndicatorCell';

export interface ActivityTableProps extends ActivityActionsProps {
  rows: ActivityRow[];
  view: ActivityTableView;
}

const ACTIONS_WIDTH = 88;

/**
 * Wide screens: one row per activity. The columns share the width of the screen (D-032), so the
 * indicators view shows the eight indicators and the inputs view the data entered.
 */
export function ActivityTable({ rows, view, onEdit, onDelete }: Readonly<ActivityTableProps>) {
  const columns = view === ActivityTableView.INDICATORS ? INDICATOR_COLUMNS : INPUT_COLUMNS;
  return (
    <View>
      <View style={[styles.row, styles.headerRow]}>
        <Text style={[styles.cell, styles.header, { flex: NAME_FLEX }]}>Actividad</Text>
        {columns.map(({ abbreviation, name, flex }) => (
          <Text
            key={abbreviation}
            accessibilityLabel={name}
            style={[styles.cell, styles.header, styles.numeric, { flex }]}
          >
            {abbreviation}
          </Text>
        ))}
        <View style={styles.actions} />
      </View>
      {rows.map((row) => (
        <View key={row.activity.id} testID={`activity-${row.activity.id}`} style={styles.row}>
          <Text style={[styles.cell, styles.name, { flex: NAME_FLEX }]}>{row.activity.name}</Text>
          {view === ActivityTableView.INDICATORS ? (
            <IndicatorCells row={row} />
          ) : (
            INPUT_COLUMNS.map(({ abbreviation, flex, format }) => (
              <Text
                key={abbreviation}
                style={[styles.cell, styles.value, styles.numeric, { flex }]}
              >
                {format(row.activity)}
              </Text>
            ))
          )}
          <View style={[styles.cell, styles.actions]}>
            <ActivityActions activity={row.activity} stacked onEdit={onEdit} onDelete={onDelete} />
          </View>
        </View>
      ))}
    </View>
  );
}

function IndicatorCells({ row: { activity, indicators } }: Readonly<{ row: ActivityRow }>) {
  if (indicators === null) {
    return (
      <Text
        testID={`indicators-${activity.id}`}
        style={[styles.cell, styles.calculating, { flex: INDICATORS_FLEX }]}
      >
        Calculando…
      </Text>
    );
  }
  return (
    <>
      {INDICATOR_COLUMNS.map((column) => (
        <View key={column.abbreviation} style={[styles.cell, { flex: column.flex }]}>
          <IndicatorCell column={column} activity={activity} indicators={indicators} compact />
        </View>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    borderBottomWidth: 1,
    borderColor: colors.border,
    flexDirection: 'row',
  },
  headerRow: { borderBottomWidth: 2 },
  cell: { minWidth: 0, paddingHorizontal: spacing.xs, paddingVertical: spacing.md },
  header: { color: colors.muted, fontSize: fontSize.sm, fontWeight: '700' },
  name: { color: colors.text, fontSize: fontSize.md, fontWeight: '600' },
  value: { color: colors.text, fontSize: fontSize.sm },
  numeric: { textAlign: 'right' },
  calculating: { color: colors.muted, fontSize: fontSize.sm, fontStyle: 'italic' },
  actions: { alignItems: 'flex-end', width: ACTIONS_WIDTH },
});
