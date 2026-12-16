import type {
  ActivityInput,
  EvmIndicators,
  ProjectIndicatorsResponse,
} from '@evm-dashboard/contracts';
import type { Resource } from '../hooks/use-resource';

export interface ActivityRow {
  activity: ActivityInput;
  /** null while the indicators are being calculated again after a change (D-010). */
  indicators: EvmIndicators | null;
}

/**
 * Each activity of the project with its indicators, matched by id. The inputs come from the
 * project, so the table still works when the indicators are unavailable (D-018).
 */
export function activityRows(
  activities: ActivityInput[],
  indicators: Resource<ProjectIndicatorsResponse>,
): ActivityRow[] {
  const calculated =
    indicators.loading || indicators.data === null ? [] : indicators.data.activities;
  const byId = new Map(calculated.map((activity) => [activity.id, activity.indicators]));
  return activities.map((activity) => ({ activity, indicators: byId.get(activity.id) ?? null }));
}
