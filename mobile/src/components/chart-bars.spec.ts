import { INDICATORS } from '../test-support/fixtures';
import { chartColors } from '../theme/tokens';
import { chartBars, chartMaxValue } from './chart-bars';

describe('chartBars', () => {
  it('gives each activity its PV, EV and AC bars, labelled once with its name', () => {
    const bars = chartBars(INDICATORS.activities);

    expect(bars.map(({ value, frontColor, label }) => [value, frontColor, label])).toEqual([
      [5000, chartColors.plannedValue, 'Diseño'],
      [6000, chartColors.earnedValue, undefined],
      [4800, chartColors.actualCost, undefined],
    ]);
  });

  it('separates the activities more than the bars of one activity', () => {
    const [design] = INDICATORS.activities;
    const two = design ? [design, { ...design, id: 'other', name: 'Pruebas' }] : [];

    const spacings = chartBars(two).map(({ spacing }) => spacing ?? 0);
    expect(spacings[0]).toBeLessThan(spacings[2] ?? 0);
    expect(chartBars(two)[3]?.label).toBe('Pruebas');
  });
});

describe('chartMaxValue', () => {
  const bars = (...values: number[]) => values.map((value) => ({ value }));

  it.each([
    [[5000, 6000, 4800], 8000],
    [[10000, 20000, 30000], 32000],
    [[32800], 36000],
    [[67862.07], 80000],
    [[4], 4],
    [[0.5], 0.8],
  ])('rounds the highest of %j up to %d, four round steps', (values, max) => {
    expect(chartMaxValue(bars(...values))).toBeCloseTo(max);
  });

  it('keeps a range when every bar is 0', () => {
    expect(chartMaxValue(bars(0, 0))).toBe(4);
  });
});
