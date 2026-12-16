import { todayIsoDate } from './dates';

describe('todayIsoDate', () => {
  it('pads the month and the day to two digits', () => {
    expect(todayIsoDate(new Date(2026, 0, 5))).toBe('2026-01-05');
  });

  it('uses the local date, not the UTC one, late at night', () => {
    expect(todayIsoDate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
  });
});
