import type { ActivityInput } from '@evm-dashboard/contracts';

/** An activity with simple inputs; each test overrides only the fields it is about. */
export function buildActivity(overrides: Partial<ActivityInput> = {}): ActivityInput {
  return {
    id: 'activity',
    name: 'Activity',
    budgetAtCompletion: 1000,
    plannedPercent: 50,
    actualPercent: 50,
    actualCost: 500,
    ...overrides,
  };
}
