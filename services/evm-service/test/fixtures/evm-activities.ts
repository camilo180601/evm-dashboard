import type { ActivityInput } from '@evm-dashboard/contracts';

export const DESIGN_ACTIVITY: ActivityInput = {
  id: 'design',
  name: 'Diseño',
  budgetAtCompletion: 10000,
  plannedPercent: 50,
  actualPercent: 60,
  actualCost: 4800,
};

export const DEVELOPMENT_ACTIVITY: ActivityInput = {
  id: 'development',
  name: 'Desarrollo',
  budgetAtCompletion: 20000,
  plannedPercent: 50,
  actualPercent: 40,
  actualCost: 8000,
};

export const TESTING_ACTIVITY: ActivityInput = {
  id: 'testing',
  name: 'Pruebas',
  budgetAtCompletion: 30000,
  plannedPercent: 50,
  actualPercent: 50,
  actualCost: 20000,
};

export const REFERENCE_CASE_ACTIVITIES: readonly ActivityInput[] = [
  DESIGN_ACTIVITY,
  DEVELOPMENT_ACTIVITY,
  TESTING_ACTIVITY,
];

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
