import {
  CostPerformanceStatus,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';

/**
 * Every interpretation text the API returns, in Spanish (D-008, D-034). The app shows them as
 * they come and has no text of its own for any status or reason.
 */
export const NOT_APPLICABLE_LABEL = 'No aplica';

export const COST_STATUS_LABELS: Record<CostPerformanceStatus, string> = {
  [CostPerformanceStatus.UNDER_BUDGET]: 'Bajo presupuesto',
  [CostPerformanceStatus.ON_BUDGET]: 'En presupuesto',
  [CostPerformanceStatus.OVER_BUDGET]: 'Sobre presupuesto',
  [CostPerformanceStatus.NOT_APPLICABLE]: NOT_APPLICABLE_LABEL,
};

export const SCHEDULE_STATUS_LABELS: Record<SchedulePerformanceStatus, string> = {
  [SchedulePerformanceStatus.AHEAD]: 'Adelantado',
  [SchedulePerformanceStatus.ON_SCHEDULE]: 'A tiempo',
  [SchedulePerformanceStatus.BEHIND]: 'Atrasado',
  [SchedulePerformanceStatus.NOT_APPLICABLE]: NOT_APPLICABLE_LABEL,
};

const REASON_LABELS: Record<UndefinedIndicatorReason, string> = {
  [UndefinedIndicatorReason.NO_ACTUAL_COST]: 'Sin costo real (AC = 0)',
  [UndefinedIndicatorReason.NO_PLANNED_VALUE]: 'Sin valor planificado (PV = 0)',
  [UndefinedIndicatorReason.NO_EARNED_VALUE]: 'Sin valor ganado frente al costo (CPI = 0)',
  [UndefinedIndicatorReason.NO_ACTIVITIES]: 'El proyecto no tiene actividades',
};

export function reasonLabel(reason: UndefinedIndicatorReason | null): string | null {
  return reason === null ? null : REASON_LABELS[reason];
}
