import {
  CostPerformanceStatus,
  type PerformanceIndex,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';
import { type EvmAmounts, scheduleVariance } from './evm-amounts';
import { roundIndex, roundMoney } from './rounding';
import { compareWithTarget, isZero, TargetComparison } from './target-comparison';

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

const COST_STATUS_LABELS: Record<CostPerformanceStatus, string> = {
  [CostPerformanceStatus.UNDER_BUDGET]: 'Bajo presupuesto',
  [CostPerformanceStatus.ON_BUDGET]: 'En presupuesto',
  [CostPerformanceStatus.OVER_BUDGET]: 'Sobre presupuesto',
  [CostPerformanceStatus.NOT_APPLICABLE]: 'No aplica',
};

const SCHEDULE_STATUS_LABELS: Record<SchedulePerformanceStatus, string> = {
  [SchedulePerformanceStatus.AHEAD]: 'Adelantado',
  [SchedulePerformanceStatus.ON_SCHEDULE]: 'A tiempo',
  [SchedulePerformanceStatus.BEHIND]: 'Atrasado',
  [SchedulePerformanceStatus.NOT_APPLICABLE]: 'No aplica',
};

function costIndex(
  value: number | null,
  status: CostPerformanceStatus,
  reason: UndefinedIndicatorReason | null,
): CostIndex {
  return { value, status, label: COST_STATUS_LABELS[status], reason };
}

function scheduleIndex(
  value: number | null,
  status: SchedulePerformanceStatus,
  reason: UndefinedIndicatorReason | null,
): ScheduleIndex {
  return { value, status, label: SCHEDULE_STATUS_LABELS[status], reason };
}

/** CPI = EV / AC. With AC = 0 it is undefined and NOT_APPLICABLE: likely unrecorded cost (D-006). */
export function calculateCostPerformanceIndex({ earnedValue, actualCost }: EvmAmounts): CostIndex {
  if (isZero(actualCost)) {
    return notApplicableCostIndex(UndefinedIndicatorReason.NO_ACTUAL_COST);
  }
  const value = roundIndex(earnedValue / actualCost);
  return costIndex(
    value,
    COST_STATUS_BY_COMPARISON[compareWithTarget(value, INDEX_ON_TARGET)],
    null,
  );
}

/** SPI = EV / PV. With PV = 0 it is undefined, but the status follows the rounded SV (D-006). */
export function calculateSchedulePerformanceIndex(amounts: EvmAmounts): ScheduleIndex {
  if (isZero(amounts.plannedValue)) {
    const variance = roundMoney(scheduleVariance(amounts));
    const comparison = compareWithTarget(variance, SCHEDULE_VARIANCE_ON_TARGET);
    return scheduleIndex(
      null,
      SCHEDULE_STATUS_BY_COMPARISON[comparison],
      UndefinedIndicatorReason.NO_PLANNED_VALUE,
    );
  }
  const value = roundIndex(amounts.earnedValue / amounts.plannedValue);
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
