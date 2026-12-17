import {
  CostPerformanceStatus,
  type ProjectIndicatorsResponse,
  type ProjectResponse,
  type ProjectSummary,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';
import { DESIGN, DESIGN_INDICATORS, REFERENCE_PROJECT } from '@evm-dashboard/reference-case';

export { DESIGN };

export const PROJECT: ProjectResponse = {
  ...REFERENCE_PROJECT,
  description: null,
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

export const UNDER_BUDGET_CPI = DESIGN_INDICATORS.costPerformanceIndex;

export const ON_BUDGET_CPI = {
  value: 1,
  status: CostPerformanceStatus.ON_BUDGET,
  label: 'En presupuesto',
  reason: null,
  reasonLabel: null,
};

export const BEHIND_SPI = {
  value: 0.97,
  status: SchedulePerformanceStatus.BEHIND,
  label: 'Atrasado',
  reason: null,
  reasonLabel: null,
};

/** CPI of an activity without actual cost (D-006). */
export const NOT_APPLICABLE_CPI = {
  value: null,
  status: CostPerformanceStatus.NOT_APPLICABLE,
  label: 'No aplica',
  reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
  reasonLabel: 'Sin costo real (AC = 0)',
};

/** SPI with PV = 0 and EV > 0: no value, but its status is AHEAD (D-006). */
export const AHEAD_WITHOUT_PLANNED_VALUE_SPI = {
  value: null,
  status: SchedulePerformanceStatus.AHEAD,
  label: 'Adelantado',
  reason: UndefinedIndicatorReason.NO_PLANNED_VALUE,
  reasonLabel: 'Sin valor planificado (PV = 0)',
};

/** A project whose only activity is "Diseño", so its consolidated figures are the activity's. */
export const INDICATORS: ProjectIndicatorsResponse = {
  projectId: PROJECT.id,
  statusDate: PROJECT.statusDate,
  activities: [{ ...DESIGN, indicators: DESIGN_INDICATORS }],
  project: {
    budgetAtCompletion: DESIGN.budgetAtCompletion,
    actualCost: DESIGN.actualCost,
    ...DESIGN_INDICATORS,
  },
};
