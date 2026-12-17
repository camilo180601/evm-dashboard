import {
  type ActivityInput,
  CostPerformanceStatus,
  type CreateActivityRequest,
  type EvmIndicators,
  type ProjectIndicators,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';

/**
 * The reference case of docs/evm/reference-case.md, the source of truth for tests and demo: its
 * inputs and the indicators the API returns for them, written once for the tests of every
 * workspace (D-035). The ids are the fixed ones of scripts/mongo-init.js, which keeps its own copy
 * of the inputs because it runs in mongosh and cannot import this package.
 */

export const REFERENCE_PROJECT = {
  id: '6760f0c2a1b2c3d4e5f60718',
  name: 'Portal de clientes',
  statusDate: '2026-12-15',
} as const;

export const DESIGN: ActivityInput = {
  id: '6760f0c2a1b2c3d4e5f60719',
  name: 'Diseño',
  budgetAtCompletion: 10000,
  plannedPercent: 50,
  actualPercent: 60,
  actualCost: 4800,
};

export const DEVELOPMENT: ActivityInput = {
  id: '6760f0c2a1b2c3d4e5f6071a',
  name: 'Desarrollo',
  budgetAtCompletion: 20000,
  plannedPercent: 50,
  actualPercent: 40,
  actualCost: 8000,
};

export const TESTING: ActivityInput = {
  id: '6760f0c2a1b2c3d4e5f6071b',
  name: 'Pruebas',
  budgetAtCompletion: 30000,
  plannedPercent: 50,
  actualPercent: 50,
  actualCost: 20000,
};

export const REFERENCE_ACTIVITIES: readonly ActivityInput[] = [DESIGN, DEVELOPMENT, TESTING];

/** The inputs as the body of POST /projects/:projectId/activities, without the id. */
export function toCreateActivityRequest(activity: ActivityInput): CreateActivityRequest {
  const { name, budgetAtCompletion, plannedPercent, actualPercent, actualCost } = activity;
  return { name, budgetAtCompletion, plannedPercent, actualPercent, actualCost };
}

const DEFINED = { reason: null, reasonLabel: null } as const;

export const DESIGN_INDICATORS: EvmIndicators = {
  plannedValue: 5000,
  earnedValue: 6000,
  costVariance: 1200,
  scheduleVariance: 1000,
  costPerformanceIndex: {
    value: 1.25,
    status: CostPerformanceStatus.UNDER_BUDGET,
    label: 'Bajo presupuesto',
    ...DEFINED,
  },
  schedulePerformanceIndex: {
    value: 1.2,
    status: SchedulePerformanceStatus.AHEAD,
    label: 'Adelantado',
    ...DEFINED,
  },
  estimateAtCompletion: { value: 8000, label: null, ...DEFINED },
  varianceAtCompletion: { value: 2000, label: null, ...DEFINED },
};

export const DEVELOPMENT_INDICATORS: EvmIndicators = {
  plannedValue: 10000,
  earnedValue: 8000,
  costVariance: 0,
  scheduleVariance: -2000,
  costPerformanceIndex: {
    value: 1,
    status: CostPerformanceStatus.ON_BUDGET,
    label: 'En presupuesto',
    ...DEFINED,
  },
  schedulePerformanceIndex: {
    value: 0.8,
    status: SchedulePerformanceStatus.BEHIND,
    label: 'Atrasado',
    ...DEFINED,
  },
  estimateAtCompletion: { value: 20000, label: null, ...DEFINED },
  varianceAtCompletion: { value: 0, label: null, ...DEFINED },
};

export const TESTING_INDICATORS: EvmIndicators = {
  plannedValue: 15000,
  earnedValue: 15000,
  costVariance: -5000,
  scheduleVariance: 0,
  costPerformanceIndex: {
    value: 0.75,
    status: CostPerformanceStatus.OVER_BUDGET,
    label: 'Sobre presupuesto',
    ...DEFINED,
  },
  schedulePerformanceIndex: {
    value: 1,
    status: SchedulePerformanceStatus.ON_SCHEDULE,
    label: 'A tiempo',
    ...DEFINED,
  },
  estimateAtCompletion: { value: 40000, label: null, ...DEFINED },
  varianceAtCompletion: { value: -10000, label: null, ...DEFINED },
};

/** Each activity with the indicators evm-service returns for it, in project order. */
export const REFERENCE_CASE: readonly { activity: ActivityInput; indicators: EvmIndicators }[] = [
  { activity: DESIGN, indicators: DESIGN_INDICATORS },
  { activity: DEVELOPMENT, indicators: DEVELOPMENT_INDICATORS },
  { activity: TESTING, indicators: TESTING_INDICATORS },
];

/** Consolidated by sums; CPI 29000 / 32800 and SPI 29000 / 30000 rounded, EAC = ΣBAC / CPI (D-009). */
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
    ...DEFINED,
  },
  schedulePerformanceIndex: {
    value: 0.97,
    status: SchedulePerformanceStatus.BEHIND,
    label: 'Atrasado',
    ...DEFINED,
  },
  estimateAtCompletion: { value: 67862.07, label: null, ...DEFINED },
  varianceAtCompletion: { value: -7862.07, label: null, ...DEFINED },
};

const NO_ACTIVITIES = {
  reason: UndefinedIndicatorReason.NO_ACTIVITIES,
  reasonLabel: 'El proyecto no tiene actividades',
} as const;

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
    ...NO_ACTIVITIES,
  },
  schedulePerformanceIndex: {
    value: null,
    status: SchedulePerformanceStatus.NOT_APPLICABLE,
    label: 'No aplica',
    ...NO_ACTIVITIES,
  },
  estimateAtCompletion: { value: null, label: 'No aplica', ...NO_ACTIVITIES },
  varianceAtCompletion: { value: null, label: 'No aplica', ...NO_ACTIVITIES },
};
