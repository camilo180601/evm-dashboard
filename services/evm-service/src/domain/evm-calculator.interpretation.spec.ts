import {
  type ActivityInput,
  CostPerformanceStatus,
  SchedulePerformanceStatus,
} from '@evm-dashboard/contracts';
import { buildActivity } from '../../test/fixtures/evm-activities';
import { calculateActivityIndicators, calculateProjectIndicators } from './evm-calculator';

interface BoundaryCase<TStatus> {
  description: string;
  activity: ActivityInput;
  roundedValue: number;
  status: TStatus;
}

const CPI_BOUNDARY_CASES: BoundaryCase<CostPerformanceStatus>[] = [
  {
    description: 'CPI 1.004 (EV 1004 / AC 1000), inside the implicit ±0.005 band',
    activity: buildActivity({ budgetAtCompletion: 2008, actualPercent: 50, actualCost: 1000 }),
    roundedValue: 1,
    status: CostPerformanceStatus.ON_BUDGET,
  },
  {
    description: 'CPI 0.995 (EV 995 / AC 1000), lower edge of the implicit band',
    activity: buildActivity({ budgetAtCompletion: 1990, actualPercent: 50, actualCost: 1000 }),
    roundedValue: 1,
    status: CostPerformanceStatus.ON_BUDGET,
  },
  {
    description: 'CPI 1.005 (EV 1005 / AC 1000), just above the band',
    activity: buildActivity({ budgetAtCompletion: 2010, actualPercent: 50, actualCost: 1000 }),
    roundedValue: 1.01,
    status: CostPerformanceStatus.UNDER_BUDGET,
  },
  {
    description: 'CPI 0.994 (EV 994 / AC 1000), just below the band',
    activity: buildActivity({ budgetAtCompletion: 1988, actualPercent: 50, actualCost: 1000 }),
    roundedValue: 0.99,
    status: CostPerformanceStatus.OVER_BUDGET,
  },
];

const SPI_BOUNDARY_CASES: BoundaryCase<SchedulePerformanceStatus>[] = [
  {
    description: 'SPI 1.004 (EV 502 / PV 500), inside the implicit ±0.005 band',
    activity: buildActivity({ budgetAtCompletion: 1000, plannedPercent: 50, actualPercent: 50.2 }),
    roundedValue: 1,
    status: SchedulePerformanceStatus.ON_SCHEDULE,
  },
  {
    description: 'SPI 0.995 (EV 398 / PV 400), lower edge of the implicit band',
    activity: buildActivity({ budgetAtCompletion: 1000, plannedPercent: 40, actualPercent: 39.8 }),
    roundedValue: 1,
    status: SchedulePerformanceStatus.ON_SCHEDULE,
  },
  {
    description: 'SPI 1.005 (EV 402 / PV 400), just above the band',
    activity: buildActivity({ budgetAtCompletion: 1000, plannedPercent: 40, actualPercent: 40.2 }),
    roundedValue: 1.01,
    status: SchedulePerformanceStatus.AHEAD,
  },
  {
    description: 'SPI 0.994 (EV 497 / PV 500), just below the band',
    activity: buildActivity({ budgetAtCompletion: 1000, plannedPercent: 50, actualPercent: 49.7 }),
    roundedValue: 0.99,
    status: SchedulePerformanceStatus.BEHIND,
  },
];

describe('Rounding and interpretation of the performance indices (D-007, D-008)', () => {
  describe.each(CPI_BOUNDARY_CASES)('$description', ({ activity, roundedValue, status }) => {
    it(`is reported rounded to two decimals as ${roundedValue}`, () => {
      expect(calculateActivityIndicators(activity).costPerformanceIndex.value).toBe(roundedValue);
    });

    it(`has status ${status}, decided on the rounded value`, () => {
      expect(calculateActivityIndicators(activity).costPerformanceIndex.status).toBe(status);
    });
  });

  describe.each(SPI_BOUNDARY_CASES)('$description', ({ activity, roundedValue, status }) => {
    it(`is reported rounded to two decimals as ${roundedValue}`, () => {
      expect(calculateActivityIndicators(activity).schedulePerformanceIndex.value).toBe(
        roundedValue,
      );
    });

    it(`has status ${status}, decided on the rounded value`, () => {
      expect(calculateActivityIndicators(activity).schedulePerformanceIndex.status).toBe(status);
    });
  });

  describe('Project CPI that floating-point sums turn into 1.0000000000000002 (ΣEV 300.3 / ΣAC 100.1 + 200.2)', () => {
    const activities = [
      buildActivity({ id: 'a', budgetAtCompletion: 600.6, actualPercent: 50, actualCost: 100.1 }),
      buildActivity({ id: 'b', budgetAtCompletion: 1000, actualPercent: 0, actualCost: 200.2 }),
    ];

    it('is reported as exactly 1', () => {
      expect(calculateProjectIndicators(activities).costPerformanceIndex.value).toBe(1);
    });

    it('has status ON_BUDGET, not UNDER_BUDGET', () => {
      expect(calculateProjectIndicators(activities).costPerformanceIndex.status).toBe(
        CostPerformanceStatus.ON_BUDGET,
      );
    });
  });

  describe('Money indicators', () => {
    it('are rounded to two decimals: EV of 33.333 % × 100 = 33.333 is reported as 33.33', () => {
      const activity = buildActivity({ budgetAtCompletion: 100, actualPercent: 33.333 });

      expect(calculateActivityIndicators(activity).earnedValue).toBe(33.33);
    });
  });
});
