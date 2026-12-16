import type { EvmIndicators, PerformanceIndex, ProjectIndicators } from '@evm-dashboard/contracts';

type IndicatorReader<T> = (indicators: T) => number | null;

export const READ_INDICATOR = {
  PV: (indicators) => indicators.plannedValue,
  EV: (indicators) => indicators.earnedValue,
  CV: (indicators) => indicators.costVariance,
  SV: (indicators) => indicators.scheduleVariance,
  CPI: (indicators) => indicators.costPerformanceIndex.value,
  SPI: (indicators) => indicators.schedulePerformanceIndex.value,
  EAC: (indicators) => indicators.estimateAtCompletion.value,
  VAC: (indicators) => indicators.varianceAtCompletion.value,
} satisfies Record<string, IndicatorReader<EvmIndicators>>;

export const READ_PROJECT_INDICATOR = {
  ...READ_INDICATOR,
  BAC: (indicators) => indicators.budgetAtCompletion,
  AC: (indicators) => indicators.actualCost,
} satisfies Record<string, IndicatorReader<ProjectIndicators>>;

export const READ_PERFORMANCE_INDEX = {
  CPI: (indicators: EvmIndicators): PerformanceIndex => indicators.costPerformanceIndex,
  SPI: (indicators: EvmIndicators): PerformanceIndex => indicators.schedulePerformanceIndex,
};

export type IndicatorName = keyof typeof READ_INDICATOR;
export type ProjectIndicatorName = keyof typeof READ_PROJECT_INDICATOR;
export type PerformanceIndexName = keyof typeof READ_PERFORMANCE_INDEX;
