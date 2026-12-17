import { isZero } from './target-comparison';

export const MONEY_DECIMALS = 2;
export const INDEX_DECIMALS = 2;

const EXPONENT_SEPARATOR = 'e';

/**
 * Moves the decimal point by editing the exponent of the number's decimal representation,
 * so 1.005 becomes exactly 100.5 instead of 100.49999999999999 (1.005 * 100).
 */
function shiftDecimalPoint(value: number, places: number): number {
  const [mantissa, exponent] = value.toExponential().split(EXPONENT_SEPARATOR) as [string, string];
  return Number(`${mantissa}${EXPONENT_SEPARATOR}${Number(exponent) + places}`);
}

/** Rounds half away from zero on the decimal value (D-007). Never returns −0. */
export function roundToDecimals(value: number, decimals: number): number {
  const roundedMagnitude = shiftDecimalPoint(
    Math.round(shiftDecimalPoint(Math.abs(value), decimals)),
    -decimals,
  );
  const signed = value < 0 ? -roundedMagnitude : roundedMagnitude;
  return Object.is(signed, -0) ? 0 : signed;
}

export function roundMoney(value: number): number {
  return roundToDecimals(value, MONEY_DECIMALS);
}

export function roundIndex(value: number): number {
  return roundToDecimals(value, INDEX_DECIMALS);
}

/**
 * What is shown decides (D-008, D-033): an amount or index that is shown as 0 counts as 0 when
 * deciding whether the indicators that depend on it are defined.
 */
export function moneyRoundsToZero(value: number): boolean {
  return isZero(roundMoney(value));
}

export function indexRoundsToZero(value: number): boolean {
  return isZero(roundIndex(value));
}
