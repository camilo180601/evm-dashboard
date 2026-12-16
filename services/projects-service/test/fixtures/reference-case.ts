import {
  CostPerformanceStatus,
  type EvmIndicators,
  type ProjectIndicators,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';

/** Inputs and results of docs/evm/reference-case.md, the source of truth for tests and demo. */
export const REFERENCE_ACTIVITIES = [
  {
    name: 'Diseño',
    budgetAtCompletion: 10000,
    plannedPercent: 50,
    actualPercent: 60,
    actualCost: 4800,
  },
  {
    name: 'Desarrollo',
    budgetAtCompletion: 20000,
    plannedPercent: 50,
    actualPercent: 40,
    actualCost: 8000,
  },
  {
    name: 'Pruebas',
    budgetAtCompletion: 30000,
    plannedPercent: 50,
    actualPercent: 50,
    actualCost: 20000,
  },
];

export const REFERENCE_INDICATORS_BY_NAME: Record<string, EvmIndicators> = {
  Diseño: {
    plannedValue: 5000,
    earnedValue: 6000,
    costVariance: 1200,
    scheduleVariance: 1000,
    costPerformanceIndex: {
      value: 1.25,
      status: CostPerformanceStatus.UNDER_BUDGET,
      label: 'Bajo presupuesto',
      reason: null,
    },
    schedulePerformanceIndex: {
      value: 1.2,
      status: SchedulePerformanceStatus.AHEAD,
      label: 'Adelantado',
      reason: null,
    },
    estimateAtCompletion: { value: 8000, reason: null },
    varianceAtCompletion: { value: 2000, reason: null },
  },
  Desarrollo: {
    plannedValue: 10000,
    earnedValue: 8000,
    costVariance: 0,
    scheduleVariance: -2000,
    costPerformanceIndex: {
      value: 1,
      status: CostPerformanceStatus.ON_BUDGET,
      label: 'En presupuesto',
      reason: null,
    },
    schedulePerformanceIndex: {
      value: 0.8,
      status: SchedulePerformanceStatus.BEHIND,
      label: 'Atrasado',
      reason: null,
    },
    estimateAtCompletion: { value: 20000, reason: null },
    varianceAtCompletion: { value: 0, reason: null },
  },
  Pruebas: {
    plannedValue: 15000,
    earnedValue: 15000,
    costVariance: -5000,
    scheduleVariance: 0,
    costPerformanceIndex: {
      value: 0.75,
      status: CostPerformanceStatus.OVER_BUDGET,
      label: 'Sobre presupuesto',
      reason: null,
    },
    schedulePerformanceIndex: {
      value: 1,
      status: SchedulePerformanceStatus.ON_SCHEDULE,
      label: 'A tiempo',
      reason: null,
    },
    estimateAtCompletion: { value: 40000, reason: null },
    varianceAtCompletion: { value: -10000, reason: null },
  },
};

export const REFERENCE_PROJECT_INDICATORS: ProjectIndicators = {
  budgetAtCompletion: 60000,
  plannedValue: 30000,
  earnedValue: 29000,
  actualCost: 32800,
  costVariance: -3800,
  scheduleVariance: -1000,
  costPerformanceIndex: {
    value: 0.88,
    status: CostPerformanceStatus.OVER_BUDGET,
    label: 'Sobre presupuesto',
    reason: null,
  },
  schedulePerformanceIndex: {
    value: 0.97,
    status: SchedulePerformanceStatus.BEHIND,
    label: 'Atrasado',
    reason: null,
  },
  estimateAtCompletion: { value: 67862.07, reason: null },
  varianceAtCompletion: { value: -7862.07, reason: null },
};

/** What evm-service returns for a project without activities (D-006). */
export const EMPTY_PROJECT_INDICATORS: ProjectIndicators = {
  budgetAtCompletion: 0,
  plannedValue: 0,
  earnedValue: 0,
  actualCost: 0,
  costVariance: 0,
  scheduleVariance: 0,
  costPerformanceIndex: {
    value: null,
    status: CostPerformanceStatus.NOT_APPLICABLE,
    label: 'No aplica',
    reason: UndefinedIndicatorReason.NO_ACTIVITIES,
  },
  schedulePerformanceIndex: {
    value: null,
    status: SchedulePerformanceStatus.NOT_APPLICABLE,
    label: 'No aplica',
    reason: UndefinedIndicatorReason.NO_ACTIVITIES,
  },
  estimateAtCompletion: { value: null, reason: UndefinedIndicatorReason.NO_ACTIVITIES },
  varianceAtCompletion: { value: null, reason: UndefinedIndicatorReason.NO_ACTIVITIES },
};
