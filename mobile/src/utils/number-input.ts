/** Optional minus, digits with or without "." every three, and an optional decimal comma. */
const ES_CO_NUMBER = /^-?(?:\d{1,3}(?:\.\d{3})+|\d+)(?:,\d+)?$/;
const THOUSANDS_SEPARATOR = '.';
const DECIMAL_COMMA = ',';
const DECIMAL_POINT = '.';

/**
 * Reads a number typed in es-CO, like every number the app shows (D-030): "10.000", "10000" and
 * "4.800,5" are valid; "10.5" is not, so a dot is never read as a decimal point by mistake.
 * Anything else gives NaN, which JSON sends as null; the API then answers with its own message
 * for that field, so the app does not repeat any validation rule (D-031).
 */
export function parseNumberInput(text: string): number {
  const trimmed = text.trim();
  if (!ES_CO_NUMBER.test(trimmed)) {
    return Number.NaN;
  }
  return Number(trimmed.replaceAll(THOUSANDS_SEPARATOR, '').replace(DECIMAL_COMMA, DECIMAL_POINT));
}

/** A value ready to edit: decimal comma, no grouping and no rounding, so saving keeps it intact. */
export function toNumberInput(value: number): string {
  return String(value).replace(DECIMAL_POINT, DECIMAL_COMMA);
}
