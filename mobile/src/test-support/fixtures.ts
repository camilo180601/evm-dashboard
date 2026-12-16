import {
  CostPerformanceStatus,
  type ProjectIndicatorsResponse,
  type ProjectResponse,
  type ProjectSummary,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';

/** "Diseño" of docs/evm/reference-case.md, as projects-service returns it. */
export const DESIGN = {
  id: '6760f0c2a1b2c3d4e5f60719',
  name: 'Diseño',
  budgetAtCompletion: 10000,
  plannedPercent: 50,
  actualPercent: 60,
  actualCost: 4800,
};

export const PROJECT: ProjectResponse = {
  id: '6760f0c2a1b2c3d4e5f60718',
  name: 'Portal de clientes',
  description: null,
  statusDate: '2026-12-15',
  activities: [DESIGN],
  createdAt: '2026-12-16T15:04:05.000Z',
  updatedAt: '2026-12-16T15:04:05.000Z',
};

export const PROJECT_SUMMARY: ProjectSummary = {
  id: PROJECT.id,
  name: PROJECT.name,
  description: null,
  statusDate: PROJECT.statusDate,
  activityCount: 1,
  createdAt: PROJECT.createdAt,
  updatedAt: PROJECT.updatedAt,
};

/** A second project, to check selection and deletion. */
export const SECOND_PROJECT: ProjectResponse = {
  ...PROJECT,
  id: '6760f0c2a1b2c3d4e5f6071a',
  name: 'App de inventario',
  description: 'Control de bodegas',
  statusDate: '2026-11-30',
  activities: [],
};

export const SECOND_PROJECT_SUMMARY: ProjectSummary = {
  ...PROJECT_SUMMARY,
  id: SECOND_PROJECT.id,
  name: SECOND_PROJECT.name,
  description: SECOND_PROJECT.description,
  statusDate: SECOND_PROJECT.statusDate,
  activityCount: 0,
};

export const UNDER_BUDGET_CPI = {
  value: 1.25,
  status: CostPerformanceStatus.UNDER_BUDGET,
  label: 'Bajo presupuesto',
  reason: null,
};

export const ON_BUDGET_CPI = {
  value: 1,
  status: CostPerformanceStatus.ON_BUDGET,
  label: 'En presupuesto',
  reason: null,
};

export const BEHIND_SPI = {
  value: 0.97,
  status: SchedulePerformanceStatus.BEHIND,
  label: 'Atrasado',
  reason: null,
};

/** CPI of an activity without actual cost (D-006). */
export const NOT_APPLICABLE_CPI = {
  value: null,
  status: CostPerformanceStatus.NOT_APPLICABLE,
  label: 'No aplica',
  reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
};

/** SPI with PV = 0 and EV > 0: no value, but its status is AHEAD (D-006). */
export const AHEAD_WITHOUT_PLANNED_VALUE_SPI = {
  value: null,
  status: SchedulePerformanceStatus.AHEAD,
  label: 'Adelantado',
  reason: UndefinedIndicatorReason.NO_PLANNED_VALUE,
};

export const INDICATORS: ProjectIndicatorsResponse = {
  projectId: PROJECT.id,
  statusDate: PROJECT.statusDate,
  activities: [
    {
      ...DESIGN,
      indicators: {
        plannedValue: 5000,
        earnedValue: 6000,
        costVariance: 1200,
        scheduleVariance: 1000,
        costPerformanceIndex: UNDER_BUDGET_CPI,
        schedulePerformanceIndex: {
          value: 1.2,
          status: SchedulePerformanceStatus.AHEAD,
          label: 'Adelantado',
          reason: null,
        },
        estimateAtCompletion: { value: 8000, reason: null },
        varianceAtCompletion: { value: 2000, reason: null },
      },
    },
  ],
  project: {
    budgetAtCompletion: 10000,
    actualCost: 4800,
    plannedValue: 5000,
    earnedValue: 6000,
    costVariance: 1200,
    scheduleVariance: 1000,
    costPerformanceIndex: UNDER_BUDGET_CPI,
    schedulePerformanceIndex: {
      value: 1.2,
      status: SchedulePerformanceStatus.AHEAD,
      label: 'Adelantado',
      reason: null,
    },
    estimateAtCompletion: { value: 8000, reason: null },
    varianceAtCompletion: { value: 2000, reason: null },
  },
};
