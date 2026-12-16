import {
  CostPerformanceStatus,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';
import { appearanceOf, describeReason, StatusTone, toneOf } from './status-appearance';

describe('toneOf', () => {
  it.each([
    [CostPerformanceStatus.UNDER_BUDGET, StatusTone.GOOD],
    [CostPerformanceStatus.ON_BUDGET, StatusTone.ON_TARGET],
    [CostPerformanceStatus.OVER_BUDGET, StatusTone.BAD],
    [CostPerformanceStatus.NOT_APPLICABLE, StatusTone.NOT_APPLICABLE],
    [SchedulePerformanceStatus.AHEAD, StatusTone.GOOD],
    [SchedulePerformanceStatus.ON_SCHEDULE, StatusTone.ON_TARGET],
    [SchedulePerformanceStatus.BEHIND, StatusTone.BAD],
    [SchedulePerformanceStatus.NOT_APPLICABLE, StatusTone.NOT_APPLICABLE],
  ])('maps %s to the %s tone', (status, tone) => {
    expect(toneOf(status)).toBe(tone);
  });
});

describe('appearanceOf', () => {
  it('gives every tone its own icon and colors', () => {
    const appearances = [
      CostPerformanceStatus.UNDER_BUDGET,
      CostPerformanceStatus.ON_BUDGET,
      CostPerformanceStatus.OVER_BUDGET,
      CostPerformanceStatus.NOT_APPLICABLE,
    ].map(appearanceOf);

    expect(new Set(appearances.map(({ icon }) => icon)).size).toBe(4);
    expect(new Set(appearances.map(({ color }) => color)).size).toBe(4);
    expect(new Set(appearances.map(({ background }) => background)).size).toBe(4);
  });

  it('draws NOT_APPLICABLE with a dashed border, unlike a good or bad status', () => {
    expect(appearanceOf(CostPerformanceStatus.NOT_APPLICABLE)).toEqual({
      icon: '⊘',
      color: '#4b5563',
      background: '#f3f4f6',
      borderStyle: 'dashed',
    });
    expect(appearanceOf(CostPerformanceStatus.UNDER_BUDGET).borderStyle).toBe('solid');
    expect(appearanceOf(SchedulePerformanceStatus.BEHIND).borderStyle).toBe('solid');
  });

  it('uses the same look for the equivalent cost and schedule statuses', () => {
    expect(appearanceOf(SchedulePerformanceStatus.AHEAD)).toEqual(
      appearanceOf(CostPerformanceStatus.UNDER_BUDGET),
    );
    expect(appearanceOf(SchedulePerformanceStatus.BEHIND)).toEqual(
      appearanceOf(CostPerformanceStatus.OVER_BUDGET),
    );
  });
});

describe('describeReason', () => {
  it.each([
    [UndefinedIndicatorReason.NO_ACTUAL_COST, 'Sin costo real (AC = 0)'],
    [UndefinedIndicatorReason.NO_PLANNED_VALUE, 'Sin valor planificado (PV = 0)'],
    [UndefinedIndicatorReason.NO_EARNED_VALUE, 'Sin valor ganado (EV = 0)'],
    [UndefinedIndicatorReason.NO_ACTIVITIES, 'El proyecto no tiene actividades'],
  ])('explains %s', (reason, description) => {
    expect(describeReason(reason)).toBe(description);
  });
});
