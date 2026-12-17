import { type Forecast, UndefinedIndicatorReason } from '@evm-dashboard/contracts';
import { costPerformanceRatio, type EvmAmounts } from './evm-amounts';
import { NOT_APPLICABLE_LABEL, reasonLabel } from './interpretation-labels';
import { indexRoundsToZero, moneyRoundsToZero, roundMoney } from './rounding';

export interface Forecasts {
  estimateAtCompletion: Forecast;
  varianceAtCompletion: Forecast;
}

/**
 * EAC needs a CPI that exists (AC > 0) and is not zero, both judged on what is shown: an AC or a
 * CPI shown as 0,00 counts as 0 (D-006, D-033).
 */
function forecastUndefinedReason(amounts: EvmAmounts): UndefinedIndicatorReason | null {
  if (moneyRoundsToZero(amounts.actualCost)) {
    return UndefinedIndicatorReason.NO_ACTUAL_COST;
  }
  if (indexRoundsToZero(costPerformanceRatio(amounts))) {
    return UndefinedIndicatorReason.NO_EARNED_VALUE;
  }
  return null;
}

function undefinedForecast(reason: UndefinedIndicatorReason): Forecast {
  return { value: null, label: NOT_APPLICABLE_LABEL, reason, reasonLabel: reasonLabel(reason) };
}

function definedForecast(value: number): Forecast {
  return { value: roundMoney(value), label: null, reason: null, reasonLabel: null };
}

export function undefinedForecasts(reason: UndefinedIndicatorReason): Forecasts {
  return {
    estimateAtCompletion: undefinedForecast(reason),
    varianceAtCompletion: undefinedForecast(reason),
  };
}

/** EAC = BAC / CPI and VAC = BAC − EAC, both from the unrounded CPI (D-007, D-009). */
export function calculateForecasts(amounts: EvmAmounts): Forecasts {
  const reason = forecastUndefinedReason(amounts);
  if (reason !== null) {
    return undefinedForecasts(reason);
  }
  const estimateAtCompletion = amounts.budgetAtCompletion / costPerformanceRatio(amounts);
  return {
    estimateAtCompletion: definedForecast(estimateAtCompletion),
    varianceAtCompletion: definedForecast(amounts.budgetAtCompletion - estimateAtCompletion),
  };
}
