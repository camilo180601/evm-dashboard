import type { ActivityWithIndicators } from '@evm-dashboard/contracts';
import { StyleSheet, Text, View } from 'react-native';
import { BarChart } from 'react-native-gifted-charts';
import { formatMoney } from '../theme/formatters';
import { chartColors, colors, fontSize, spacing } from '../theme/tokens';
import { BAR_WIDTH, CHART_SECTIONS, chartBars, chartMaxValue } from './chart-bars';

const Y_AXIS_LABEL_WIDTH = 64;
const CHART_HEIGHT = 220;

const LEGEND = [
  { color: chartColors.plannedValue, label: 'PV · valor planificado' },
  { color: chartColors.earnedValue, label: 'EV · valor ganado' },
  { color: chartColors.actualCost, label: 'AC · costo real' },
];

/** PV, EV and AC of each activity side by side (D-012). It scrolls sideways when it is wider. */
export function EvmBarChart({ activities }: Readonly<{ activities: ActivityWithIndicators[] }>) {
  const bars = chartBars(activities);
  return (
    <View style={styles.container}>
      <Text style={styles.title} accessibilityRole="header">
        PV, EV y AC por actividad
      </Text>
      <View style={styles.legend}>
        {LEGEND.map(({ color, label }) => (
          <View key={label} style={styles.legendItem}>
            <View style={[styles.swatch, { backgroundColor: color }]} />
            <Text style={styles.legendLabel}>{label}</Text>
          </View>
        ))}
      </View>
      <View
        accessible
        accessibilityLabel="Gráfica de barras con el PV, el EV y el AC de cada actividad; los valores están en la tabla de actividades"
      >
        <BarChart
          data={bars}
          maxValue={chartMaxValue(bars)}
          barWidth={BAR_WIDTH}
          height={CHART_HEIGHT}
          noOfSections={CHART_SECTIONS}
          initialSpacing={spacing.md}
          yAxisLabelWidth={Y_AXIS_LABEL_WIDTH}
          formatYLabel={(label) => formatMoney(Number(label))}
          yAxisTextStyle={styles.axisText}
          xAxisLabelTextStyle={styles.axisText}
          yAxisThickness={0}
          xAxisColor={colors.border}
          rulesColor={colors.border}
        />
      </View>
    </View>
  );
}

const SWATCH_SIZE = 12;

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  title: { color: colors.text, fontSize: fontSize.xl, fontWeight: '700' },
  legend: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.lg },
  legendItem: { alignItems: 'center', flexDirection: 'row', gap: spacing.xs },
  swatch: { borderRadius: spacing.xxs, height: SWATCH_SIZE, width: SWATCH_SIZE },
  legendLabel: { color: colors.text, fontSize: fontSize.sm },
  axisText: { color: colors.muted, fontSize: fontSize.sm },
});
