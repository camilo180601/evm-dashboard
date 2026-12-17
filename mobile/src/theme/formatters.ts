import type { Forecast } from '@evm-dashboard/contracts';

/** Every number shown in the app goes through these formatters, all in es-CO (D-030). */
const LOCALE = 'es-CO';
const MAX_MONEY_DECIMALS = 2;
const INDEX_DECIMALS = 2;
const NO_BREAK_SPACE = ' ';

const moneyFormat = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: MAX_MONEY_DECIMALS });
const indexFormat = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: INDEX_DECIMALS,
  maximumFractionDigits: INDEX_DECIMALS,
});

/** Thousands separator and up to two decimals: 67862.07 → "67.862,07", 60000 → "60.000". */
export function formatMoney(value: number): string {
  return moneyFormat.format(value);
}

/** Always two decimals with a decimal comma, so indices line up: 0.88 → "0,88", 1 → "1,00". */
export function formatIndex(value: number): string {
  return indexFormat.format(value);
}

/** Progress from 0 to 100 with the money format and a non-breaking space: 33.3 → "33,3 %". */
export function formatPercent(value: number): string {
  return `${moneyFormat.format(value)}${NO_BREAK_SPACE}%`;
}

/** EAC or VAC in the money format, or the label of the API ("No aplica") when it has no value. */
export function formatForecast({ value, label }: Forecast): string {
  return value === null ? (label ?? '') : formatMoney(value);
}
