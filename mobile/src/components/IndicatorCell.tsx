import type { ActivityInput, EvmIndicators } from '@evm-dashboard/contracts';
import { StyleSheet, Text, View } from 'react-native';
import { formatForecast, formatMoney } from '../theme/formatters';
import { colors, fontSize, spacing } from '../theme/tokens';
import { IndicatorKind, type IndicatorColumn } from './activity-columns';
import { StatusBadge } from './StatusBadge';

interface IndicatorCellProps {
  column: IndicatorColumn;
  activity: ActivityInput;
  indicators: EvmIndicators;
  /**
   * In the table: amounts aligned to the right and the small font, so the eight indicators fit
   * from 900 px (D-036). The cards keep the regular font, aligned to the left.
   */
  compact: boolean;
}

/** One indicator of an activity, exactly as the API returned it: the app interprets nothing. */
export function IndicatorCell({
  column,
  activity,
  indicators,
  compact,
}: Readonly<IndicatorCellProps>) {
  const valueStyle = [styles.value, compact && styles.compact];
  switch (column.kind) {
    case IndicatorKind.MONEY:
      return <Text style={valueStyle}>{formatMoney(column.amount(activity, indicators))}</Text>;
    case IndicatorKind.INDEX:
      return (
        <StatusBadge
          index={column.index(indicators)}
          testID={`${column.testIdPrefix}-${activity.id}`}
          compact={compact}
        />
      );
    case IndicatorKind.FORECAST: {
      const forecast = column.forecast(indicators);
      return (
        <View>
          <Text style={valueStyle}>{formatForecast(forecast)}</Text>
          {forecast.reasonLabel === null ? null : (
            <Text style={[styles.reason, compact && styles.numeric]}>{forecast.reasonLabel}</Text>
          )}
        </View>
      );
    }
  }
}

const styles = StyleSheet.create({
  value: { color: colors.text, fontSize: fontSize.md },
  reason: { color: colors.muted, fontSize: fontSize.sm, marginTop: spacing.xxs },
  compact: { fontSize: fontSize.sm, textAlign: 'right' },
  numeric: { textAlign: 'right' },
});
