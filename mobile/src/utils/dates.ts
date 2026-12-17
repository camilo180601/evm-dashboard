const DATE_PART_LENGTH = 2;
const MONTH_OFFSET = 1;

const twoDigits = (part: number) => String(part).padStart(DATE_PART_LENGTH, '0');

/** Today in the device's time zone, as the YYYY-MM-DD the API expects for statusDate (D-004, D-028). */
export function todayIsoDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${twoDigits(now.getMonth() + MONTH_OFFSET)}-${twoDigits(now.getDate())}`;
}
