import type { Forecast, ProjectIndicators } from '@evm-dashboard/contracts';
import { formatMoney } from '../theme/formatters';
import { describeReason } from '../theme/status-appearance';

export interface Metric {
  abbreviation: string;
  name: string;
  formula: string | null;
  /** Formatted value, or "No aplica" when the API returned none. */
  value: string;
  /** Why there is no value, as the API explained it (D-006). */
  reason: string | null;
}

const NOT_APPLICABLE = 'No aplica';

function amount(abbreviation: string, name: string, formula: string | null, value: number): Metric {
  return { abbreviation, name, formula, value: formatMoney(value), reason: null };
}

function forecast(
  abbreviation: string,
  name: string,
  formula: string,
  { value, reason }: Forecast,
): Metric {
  return {
    abbreviation,
    name,
    formula,
    value: value === null ? NOT_APPLICABLE : formatMoney(value),
    reason: reason === null ? null : describeReason(reason),
  };
}

/**
 * The consolidated figures of the project in the order PMI reads them: budget, the three base
 * values, their variances and the forecast. Only presented; every number comes from the API.
 */
export function projectMetrics(project: ProjectIndicators): Metric[] {
  return [
    amount('BAC', 'Presupuesto total', null, project.budgetAtCompletion),
    amount('PV', 'Valor planificado', '% planificado × BAC', project.plannedValue),
    amount('EV', 'Valor ganado', '% real × BAC', project.earnedValue),
    amount('AC', 'Costo real', null, project.actualCost),
    amount('CV', 'Variación de costo', 'EV − AC', project.costVariance),
    amount('SV', 'Variación de cronograma', 'EV − PV', project.scheduleVariance),
    forecast('EAC', 'Estimado al completar', 'BAC / CPI', project.estimateAtCompletion),
    forecast('VAC', 'Variación al completar', 'BAC − EAC', project.varianceAtCompletion),
  ];
}
