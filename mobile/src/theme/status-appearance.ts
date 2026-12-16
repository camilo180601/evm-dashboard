import {
  CostPerformanceStatus,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';

/**
 * How each status returned by the API looks. The tone comes only from the status, never from the
 * value (D-006): the app does not interpret EVM, it only presents what evm-service decided.
 */
export enum StatusTone {
  GOOD = 'good',
  ON_TARGET = 'onTarget',
  BAD = 'bad',
  NOT_APPLICABLE = 'notApplicable',
}

export type PerformanceStatus = CostPerformanceStatus | SchedulePerformanceStatus;

export interface ToneAppearance {
  icon: string;
  color: string;
  background: string;
  borderStyle: 'solid' | 'dashed';
}

const TONE_BY_STATUS: Record<PerformanceStatus, StatusTone> = {
  [CostPerformanceStatus.UNDER_BUDGET]: StatusTone.GOOD,
  [CostPerformanceStatus.ON_BUDGET]: StatusTone.ON_TARGET,
  [CostPerformanceStatus.OVER_BUDGET]: StatusTone.BAD,
  [SchedulePerformanceStatus.AHEAD]: StatusTone.GOOD,
  [SchedulePerformanceStatus.ON_SCHEDULE]: StatusTone.ON_TARGET,
  [SchedulePerformanceStatus.BEHIND]: StatusTone.BAD,
  [CostPerformanceStatus.NOT_APPLICABLE]: StatusTone.NOT_APPLICABLE,
};

/** Icon, color and border differ, so the tone does not depend on color alone. */
const APPEARANCE_BY_TONE: Record<StatusTone, ToneAppearance> = {
  [StatusTone.GOOD]: { icon: '✓', color: '#166534', background: '#dcfce7', borderStyle: 'solid' },
  [StatusTone.ON_TARGET]: {
    icon: '=',
    color: '#1e40af',
    background: '#dbeafe',
    borderStyle: 'solid',
  },
  [StatusTone.BAD]: { icon: '✗', color: '#991b1b', background: '#fee2e2', borderStyle: 'solid' },
  [StatusTone.NOT_APPLICABLE]: {
    icon: '⊘',
    color: '#4b5563',
    background: '#f3f4f6',
    borderStyle: 'dashed',
  },
};

const REASON_DESCRIPTIONS: Record<UndefinedIndicatorReason, string> = {
  [UndefinedIndicatorReason.NO_ACTUAL_COST]: 'Sin costo real (AC = 0)',
  [UndefinedIndicatorReason.NO_PLANNED_VALUE]: 'Sin valor planificado (PV = 0)',
  [UndefinedIndicatorReason.NO_EARNED_VALUE]: 'Sin valor ganado (EV = 0)',
  [UndefinedIndicatorReason.NO_ACTIVITIES]: 'El proyecto no tiene actividades',
};

export function toneOf(status: PerformanceStatus): StatusTone {
  return TONE_BY_STATUS[status];
}

export function appearanceOf(status: PerformanceStatus): ToneAppearance {
  return APPEARANCE_BY_TONE[toneOf(status)];
}

export function describeReason(reason: UndefinedIndicatorReason): string {
  return REASON_DESCRIPTIONS[reason];
}
