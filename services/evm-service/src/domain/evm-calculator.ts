import {
  type ActivityIndicators,
  type ActivityInput,
  type EvmCalculationResult,
  type EvmIndicators,
  type ProjectIndicators,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';
import {
  amountsFromActivity,
  costVariance,
  type EvmAmounts,
  scheduleVariance,
  sumAmounts,
} from './evm-amounts';
import { calculateForecasts, undefinedForecasts } from './forecasts';
import {
  calculateCostPerformanceIndex,
  calculateSchedulePerformanceIndex,
  notApplicableCostIndex,
  notApplicableScheduleIndex,
} from './performance-indices';
import { roundMoney } from './rounding';

function calculateIndicators(amounts: EvmAmounts): EvmIndicators {
  return {
    plannedValue: roundMoney(amounts.plannedValue),
    earnedValue: roundMoney(amounts.earnedValue),
    costVariance: roundMoney(costVariance(amounts)),
    scheduleVariance: roundMoney(scheduleVariance(amounts)),
    costPerformanceIndex: calculateCostPerformanceIndex(amounts),
    schedulePerformanceIndex: calculateSchedulePerformanceIndex(amounts),
    ...calculateForecasts(amounts),
  };
}

/** Without activities nothing is measurable: sums are 0 and every ratio is NOT_APPLICABLE (D-006). */
function indicatorsWithoutActivities(): EvmIndicators {
  const reason = UndefinedIndicatorReason.NO_ACTIVITIES;
  return {
    plannedValue: 0,
    earnedValue: 0,
    costVariance: 0,
    scheduleVariance: 0,
    costPerformanceIndex: notApplicableCostIndex(reason),
    schedulePerformanceIndex: notApplicableScheduleIndex(reason),
    ...undefinedForecasts(reason),
  };
}

export function calculateActivityIndicators(activity: ActivityInput): ActivityIndicators {
  return { id: activity.id, ...calculateIndicators(amountsFromActivity(activity)) };
}

export function calculateProjectIndicators(
  activities: readonly ActivityInput[],
): ProjectIndicators {
  const totals = sumAmounts(activities.map(amountsFromActivity));
  const indicators =
    activities.length === 0 ? indicatorsWithoutActivities() : calculateIndicators(totals);
  return {
    budgetAtCompletion: roundMoney(totals.budgetAtCompletion),
    actualCost: roundMoney(totals.actualCost),
    ...indicators,
  };
}

export function calculateEvm(activities: readonly ActivityInput[]): EvmCalculationResult {
  return {
    activities: activities.map(calculateActivityIndicators),
    project: calculateProjectIndicators(activities),
  };
}
