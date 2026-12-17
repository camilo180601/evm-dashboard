import type { ActivityInput } from '@evm-dashboard/contracts';

const PERCENT_SCALE = 100;

/** Unrounded money amounts from which every indicator is derived (D-007). */
export interface EvmAmounts {
  budgetAtCompletion: number;
  plannedValue: number;
  earnedValue: number;
  actualCost: number;
}

const ZERO_AMOUNTS: EvmAmounts = {
  budgetAtCompletion: 0,
  plannedValue: 0,
  earnedValue: 0,
  actualCost: 0,
};

/** Multiplies before dividing so whole-number inputs keep exact results (D-005). */
export function valueFromPercent(budgetAtCompletion: number, percent: number): number {
  return (budgetAtCompletion * percent) / PERCENT_SCALE;
}

export function amountsFromActivity(activity: ActivityInput): EvmAmounts {
  return {
    budgetAtCompletion: activity.budgetAtCompletion,
    plannedValue: valueFromPercent(activity.budgetAtCompletion, activity.plannedPercent),
    earnedValue: valueFromPercent(activity.budgetAtCompletion, activity.actualPercent),
    actualCost: activity.actualCost,
  };
}

function addAmounts(total: EvmAmounts, amounts: EvmAmounts): EvmAmounts {
  return {
    budgetAtCompletion: total.budgetAtCompletion + amounts.budgetAtCompletion,
    plannedValue: total.plannedValue + amounts.plannedValue,
    earnedValue: total.earnedValue + amounts.earnedValue,
    actualCost: total.actualCost + amounts.actualCost,
  };
}

/** Project consolidation adds money amounts; indices are never averaged. */
export function sumAmounts(amounts: readonly EvmAmounts[]): EvmAmounts {
  return amounts.reduce(addAmounts, ZERO_AMOUNTS);
}

export function costVariance({ earnedValue, actualCost }: EvmAmounts): number {
  return earnedValue - actualCost;
}

export function scheduleVariance({ earnedValue, plannedValue }: EvmAmounts): number {
  return earnedValue - plannedValue;
}

/** CPI before rounding. Callers make sure AC is not 0. */
export function costPerformanceRatio({ earnedValue, actualCost }: EvmAmounts): number {
  return earnedValue / actualCost;
}

/** SPI before rounding. Callers make sure PV is not 0. */
export function schedulePerformanceRatio({ earnedValue, plannedValue }: EvmAmounts): number {
  return earnedValue / plannedValue;
}
