import { type Forecast, UndefinedIndicatorReason } from '@evm-dashboard/contracts';
import type { EvmAmounts } from './evm-amounts';
import { roundMoney } from './rounding';
import { isZero } from './target-comparison';

export interface Forecasts {
  estimateAtCompletion: Forecast;
  varianceAtCompletion: Forecast;
}

/** EAC needs a CPI that exists (AC > 0) and is not zero (EV > 0). */
function forecastUndefinedReason({
  earnedValue,
  actualCost,
}: EvmAmounts): UndefinedIndicatorReason | null {
  if (isZero(actualCost)) {
    return UndefinedIndicatorReason.NO_ACTUAL_COST;
  }
  if (isZero(earnedValue)) {
    return UndefinedIndicatorReason.NO_EARNED_VALUE;
  }
  return null;
}

export function undefinedForecasts(reason: UndefinedIndicatorReason): Forecasts {
  return {
    estimateAtCompletion: { value: null, reason },
    varianceAtCompletion: { value: null, reason },
  };
}

/** EAC = BAC / CPI and VAC = BAC − EAC, both from the unrounded CPI (D-007, D-009). */
export function calculateForecasts(amounts: EvmAmounts): Forecasts {
  const reason = forecastUndefinedReason(amounts);
  if (reason !== null) {
    return undefinedForecasts(reason);
  }
  const costPerformanceIndex = amounts.earnedValue / amounts.actualCost;
  const estimateAtCompletion = amounts.budgetAtCompletion / costPerformanceIndex;
  return {
    estimateAtCompletion: { value: roundMoney(estimateAtCompletion), reason: null },
    varianceAtCompletion: {
      value: roundMoney(amounts.budgetAtCompletion - estimateAtCompletion),
      reason: null,
    },
  };
}
