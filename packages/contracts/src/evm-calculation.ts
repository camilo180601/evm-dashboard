import type {
  CostPerformanceStatus,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from './evm-status';

/** Inputs of one activity. Percentages go from 0 to 100 (D-005). */
export interface ActivityInput {
  id: string;
  name: string;
  budgetAtCompletion: number;
  plannedPercent: number;
  actualPercent: number;
  actualCost: number;
}

/** CPI or SPI. `status` does not depend on `value`: a null index can still be AHEAD (D-006). */
export interface PerformanceIndex<
  TStatus extends CostPerformanceStatus | SchedulePerformanceStatus =
    CostPerformanceStatus | SchedulePerformanceStatus,
> {
  value: number | null;
  status: TStatus;
  label: string;
  reason: UndefinedIndicatorReason | null;
}

/** EAC or VAC. */
export interface Forecast {
  value: number | null;
  reason: UndefinedIndicatorReason | null;
}

export interface EvmIndicators {
  plannedValue: number;
  earnedValue: number;
  costVariance: number;
  scheduleVariance: number;
  costPerformanceIndex: PerformanceIndex<CostPerformanceStatus>;
  schedulePerformanceIndex: PerformanceIndex<SchedulePerformanceStatus>;
  estimateAtCompletion: Forecast;
  varianceAtCompletion: Forecast;
}

export interface ActivityIndicators extends EvmIndicators {
  id: string;
}

export interface ProjectIndicators extends EvmIndicators {
  budgetAtCompletion: number;
  actualCost: number;
}

export interface EvmCalculationRequest {
  activities: ActivityInput[];
}

export interface EvmCalculationResult {
  activities: ActivityIndicators[];
  project: ProjectIndicators;
}
