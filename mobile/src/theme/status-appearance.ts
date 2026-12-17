import { CostPerformanceStatus, SchedulePerformanceStatus } from '@evm-dashboard/contracts';
import { statusColors } from './tokens';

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
  [StatusTone.GOOD]: { icon: '✓', ...statusColors.good, borderStyle: 'solid' },
  [StatusTone.ON_TARGET]: { icon: '=', ...statusColors.onTarget, borderStyle: 'solid' },
  [StatusTone.BAD]: { icon: '✗', ...statusColors.bad, borderStyle: 'solid' },
  [StatusTone.NOT_APPLICABLE]: { icon: '⊘', ...statusColors.notApplicable, borderStyle: 'dashed' },
};

export function toneOf(status: PerformanceStatus): StatusTone {
  return TONE_BY_STATUS[status];
}

export function appearanceOf(status: PerformanceStatus): ToneAppearance {
  return APPEARANCE_BY_TONE[toneOf(status)];
}
