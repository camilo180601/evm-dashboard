import {
  CostPerformanceStatus,
  type PerformanceIndex,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';
import {
  costPerformanceRatio,
  type EvmAmounts,
  schedulePerformanceRatio,
  scheduleVariance,
} from './evm-amounts';
import { COST_STATUS_LABELS, reasonLabel, SCHEDULE_STATUS_LABELS } from './interpretation-labels';
import { moneyRoundsToZero, roundIndex, roundMoney } from './rounding';
import { compareWithTarget, TargetComparison } from './target-comparison';

type CostIndex = PerformanceIndex<CostPerformanceStatus>;
type ScheduleIndex = PerformanceIndex<SchedulePerformanceStatus>;

/** An index of exactly 1 means the plan is being met (D-008). */
const INDEX_ON_TARGET = 1;
/** When SPI is undefined, the schedule status comes from the sign of SV (D-006). */
const SCHEDULE_VARIANCE_ON_TARGET = 0;

const COST_STATUS_BY_COMPARISON: Record<TargetComparison, CostPerformanceStatus> = {
  [TargetComparison.ABOVE]: CostPerformanceStatus.UNDER_BUDGET,
  [TargetComparison.AT]: CostPerformanceStatus.ON_BUDGET,
  [TargetComparison.BELOW]: CostPerformanceStatus.OVER_BUDGET,
};

const SCHEDULE_STATUS_BY_COMPARISON: Record<TargetComparison, SchedulePerformanceStatus> = {
  [TargetComparison.ABOVE]: SchedulePerformanceStatus.AHEAD,
  [TargetComparison.AT]: SchedulePerformanceStatus.ON_SCHEDULE,
  [TargetComparison.BELOW]: SchedulePerformanceStatus.BEHIND,
};

function costIndex(
  value: number | null,
  status: CostPerformanceStatus,
  reason: UndefinedIndicatorReason | null,
): CostIndex {
  return {
    value,
    status,
    label: COST_STATUS_LABELS[status],
    reason,
    reasonLabel: reasonLabel(reason),
  };
}

function scheduleIndex(
  value: number | null,
  status: SchedulePerformanceStatus,
  reason: UndefinedIndicatorReason | null,
): ScheduleIndex {
  return {
    value,
    status,
    label: SCHEDULE_STATUS_LABELS[status],
    reason,
    reasonLabel: reasonLabel(reason),
  };
}

/**
 * CPI = EV / AC. With an AC shown as 0 it is undefined and NOT_APPLICABLE: likely unrecorded cost
 * (D-006, D-033).
 */
export function calculateCostPerformanceIndex(amounts: EvmAmounts): CostIndex {
  if (moneyRoundsToZero(amounts.actualCost)) {
    return notApplicableCostIndex(UndefinedIndicatorReason.NO_ACTUAL_COST);
  }
  const value = roundIndex(costPerformanceRatio(amounts));
  return costIndex(
    value,
    COST_STATUS_BY_COMPARISON[compareWithTarget(value, INDEX_ON_TARGET)],
    null,
  );
}

/**
 * SPI = EV / PV. With a PV shown as 0 it is undefined, but the status follows the rounded SV
 * (D-006, D-033).
 */
export function calculateSchedulePerformanceIndex(amounts: EvmAmounts): ScheduleIndex {
  if (moneyRoundsToZero(amounts.plannedValue)) {
    const variance = roundMoney(scheduleVariance(amounts));
    const comparison = compareWithTarget(variance, SCHEDULE_VARIANCE_ON_TARGET);
    return scheduleIndex(
      null,
      SCHEDULE_STATUS_BY_COMPARISON[comparison],
      UndefinedIndicatorReason.NO_PLANNED_VALUE,
    );
  }
  const value = roundIndex(schedulePerformanceRatio(amounts));
  return scheduleIndex(
    value,
    SCHEDULE_STATUS_BY_COMPARISON[compareWithTarget(value, INDEX_ON_TARGET)],
    null,
  );
}

export function notApplicableCostIndex(reason: UndefinedIndicatorReason): CostIndex {
  return costIndex(null, CostPerformanceStatus.NOT_APPLICABLE, reason);
}

export function notApplicableScheduleIndex(reason: UndefinedIndicatorReason): ScheduleIndex {
  return scheduleIndex(null, SchedulePerformanceStatus.NOT_APPLICABLE, reason);
}
