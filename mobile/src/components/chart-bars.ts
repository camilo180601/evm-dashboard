import type { ActivityWithIndicators } from '@evm-dashboard/contracts';
import type { barDataItem } from 'react-native-gifted-charts';
import { chartColors } from '../theme/tokens';

export const BAR_WIDTH = 18;
const BAR_GAP = 2;
const GROUP_GAP = 28;
const BARS_PER_ACTIVITY = 3;
export const CHART_SECTIONS = 4;
const DECIMAL_BASE = 10;
/** With every bar at 0 the axis still needs a range: one unit per section. */
const EMPTY_CHART_MAX = CHART_SECTIONS;
/** The name of the activity spans its three bars. */
const GROUP_WIDTH = BARS_PER_ACTIVITY * BAR_WIDTH + (BARS_PER_ACTIVITY - 1) * BAR_GAP;

/**
 * Three bars per activity, PV, EV and AC, side by side and labelled with its name. PV and EV
 * come from the API; AC is the input the user typed. Nothing is calculated here.
 */
export function chartBars(activities: ActivityWithIndicators[]): barDataItem[] {
  return activities.flatMap((activity) => [
    {
      value: activity.indicators.plannedValue,
      frontColor: chartColors.plannedValue,
      spacing: BAR_GAP,
      label: activity.name,
      labelWidth: GROUP_WIDTH,
    },
    {
      value: activity.indicators.earnedValue,
      frontColor: chartColors.earnedValue,
      spacing: BAR_GAP,
    },
    { value: activity.actualCost, frontColor: chartColors.actualCost, spacing: GROUP_GAP },
  ]);
}

/**
 * The top of the vertical axis, rounded up so each of its sections is a round step (1, 2, 3…
 * times a power of ten): with a highest bar of 6.000, the axis reads 0, 2.000, 4.000, 6.000 and
 * 8.000 instead of the uneven steps the chart picks by itself.
 */
export function chartMaxValue(bars: barDataItem[]): number {
  const highest = Math.max(0, ...bars.map(({ value }) => value ?? 0));
  if (highest === 0) {
    return EMPTY_CHART_MAX;
  }
  const rawStep = highest / CHART_SECTIONS;
  const magnitude = DECIMAL_BASE ** Math.floor(Math.log10(rawStep));
  return Math.ceil(rawStep / magnitude) * magnitude * CHART_SECTIONS;
}
