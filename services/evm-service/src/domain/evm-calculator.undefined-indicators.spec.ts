import {
  CostPerformanceStatus,
  type Forecast,
  type PerformanceIndex,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';
import { buildActivity } from '../../test/fixtures/evm-activities';
import { calculateActivityIndicators, calculateProjectIndicators } from './evm-calculator';

interface UndefinedIndexCase {
  situation: string;
  calculate: () => PerformanceIndex;
  value: number | null;
  status: CostPerformanceStatus | SchedulePerformanceStatus;
  reason: UndefinedIndicatorReason | null;
  label: string;
}

interface UndefinedForecastCase {
  situation: string;
  calculate: () => Forecast;
  reason: UndefinedIndicatorReason;
}

const STARTED_AHEAD_OF_PLAN = buildActivity({
  plannedPercent: 0,
  actualPercent: 10,
  actualCost: 100,
});
const NOTHING_PLANNED_NOTHING_DONE = buildActivity({
  plannedPercent: 0,
  actualPercent: 0,
  actualCost: 0,
});
const WORK_WITHOUT_RECORDED_COST = buildActivity({ actualPercent: 50, actualCost: 0 });
const NOT_STARTED_WITHOUT_COST = buildActivity({ actualPercent: 0, actualCost: 0 });
const COST_WITHOUT_PROGRESS = buildActivity({ actualPercent: 0, actualCost: 500 });

const UNDEFINED_INDEX_CASES: UndefinedIndexCase[] = [
  {
    situation: 'SPI when PV = 0 and EV > 0 (the activity started ahead of plan)',
    calculate: () => calculateActivityIndicators(STARTED_AHEAD_OF_PLAN).schedulePerformanceIndex,
    value: null,
    status: SchedulePerformanceStatus.AHEAD,
    reason: UndefinedIndicatorReason.NO_PLANNED_VALUE,
    label: 'Adelantado',
  },
  {
    situation: 'SPI when PV = 0 and EV = 0 (nothing planned, nothing done)',
    calculate: () =>
      calculateActivityIndicators(NOTHING_PLANNED_NOTHING_DONE).schedulePerformanceIndex,
    value: null,
    status: SchedulePerformanceStatus.ON_SCHEDULE,
    reason: UndefinedIndicatorReason.NO_PLANNED_VALUE,
    label: 'A tiempo',
  },
  {
    situation: 'SPI when PV = 0 and the SV rounds to 0 (EV 0.004)',
    calculate: () =>
      calculateActivityIndicators(
        buildActivity({
          budgetAtCompletion: 0.4,
          plannedPercent: 0,
          actualPercent: 1,
          actualCost: 0.004,
        }),
      ).schedulePerformanceIndex,
    value: null,
    status: SchedulePerformanceStatus.ON_SCHEDULE,
    reason: UndefinedIndicatorReason.NO_PLANNED_VALUE,
    label: 'A tiempo',
  },
  {
    situation: 'CPI when AC = 0 and EV > 0 (cost not recorded yet)',
    calculate: () => calculateActivityIndicators(WORK_WITHOUT_RECORDED_COST).costPerformanceIndex,
    value: null,
    status: CostPerformanceStatus.NOT_APPLICABLE,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
    label: 'No aplica',
  },
  {
    situation: 'CPI when AC = 0 and EV = 0 (activity not started)',
    calculate: () => calculateActivityIndicators(NOT_STARTED_WITHOUT_COST).costPerformanceIndex,
    value: null,
    status: CostPerformanceStatus.NOT_APPLICABLE,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
    label: 'No aplica',
  },
  {
    situation: 'CPI when EV = 0 and AC > 0 (money spent, no progress)',
    calculate: () => calculateActivityIndicators(COST_WITHOUT_PROGRESS).costPerformanceIndex,
    value: 0,
    status: CostPerformanceStatus.OVER_BUDGET,
    reason: null,
    label: 'Sobre presupuesto',
  },
  {
    situation: 'Project CPI when no activity has recorded cost',
    calculate: () =>
      calculateProjectIndicators([
        buildActivity({ id: 'a', actualCost: 0 }),
        buildActivity({ id: 'b', actualCost: 0 }),
      ]).costPerformanceIndex,
    value: null,
    status: CostPerformanceStatus.NOT_APPLICABLE,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
    label: 'No aplica',
  },
  {
    situation: 'Project SPI when nothing was planned but work was done',
    calculate: () => calculateProjectIndicators([STARTED_AHEAD_OF_PLAN]).schedulePerformanceIndex,
    value: null,
    status: SchedulePerformanceStatus.AHEAD,
    reason: UndefinedIndicatorReason.NO_PLANNED_VALUE,
    label: 'Adelantado',
  },
  {
    situation: 'Project CPI without activities',
    calculate: () => calculateProjectIndicators([]).costPerformanceIndex,
    value: null,
    status: CostPerformanceStatus.NOT_APPLICABLE,
    reason: UndefinedIndicatorReason.NO_ACTIVITIES,
    label: 'No aplica',
  },
  {
    situation: 'Project SPI without activities (NO_ACTIVITIES takes precedence over the SV rule)',
    calculate: () => calculateProjectIndicators([]).schedulePerformanceIndex,
    value: null,
    status: SchedulePerformanceStatus.NOT_APPLICABLE,
    reason: UndefinedIndicatorReason.NO_ACTIVITIES,
    label: 'No aplica',
  },
];

const UNDEFINED_FORECAST_CASES: UndefinedForecastCase[] = [
  {
    situation: 'EAC when CPI = 0 (EV = 0 and AC > 0)',
    calculate: () => calculateActivityIndicators(COST_WITHOUT_PROGRESS).estimateAtCompletion,
    reason: UndefinedIndicatorReason.NO_EARNED_VALUE,
  },
  {
    situation: 'VAC when CPI = 0 (EV = 0 and AC > 0)',
    calculate: () => calculateActivityIndicators(COST_WITHOUT_PROGRESS).varianceAtCompletion,
    reason: UndefinedIndicatorReason.NO_EARNED_VALUE,
  },
  {
    situation: 'EAC when CPI is undefined (AC = 0)',
    calculate: () => calculateActivityIndicators(WORK_WITHOUT_RECORDED_COST).estimateAtCompletion,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
  },
  {
    situation: 'VAC when CPI is undefined (AC = 0)',
    calculate: () => calculateActivityIndicators(WORK_WITHOUT_RECORDED_COST).varianceAtCompletion,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
  },
  {
    situation: 'Project EAC without activities',
    calculate: () => calculateProjectIndicators([]).estimateAtCompletion,
    reason: UndefinedIndicatorReason.NO_ACTIVITIES,
  },
  {
    situation: 'Project VAC without activities',
    calculate: () => calculateProjectIndicators([]).varianceAtCompletion,
    reason: UndefinedIndicatorReason.NO_ACTIVITIES,
  },
];

describe('Undefined indicators (D-006, table in docs/architecture.md)', () => {
  describe.each(UNDEFINED_INDEX_CASES)(
    '$situation',
    ({ calculate, value, status, reason, label }) => {
      it(`has value ${String(value)}`, () => {
        expect(calculate().value).toBe(value);
      });

      it(`has status ${status}`, () => {
        expect(calculate().status).toBe(status);
      });

      it(`has reason ${String(reason)}`, () => {
        expect(calculate().reason).toBe(reason);
      });

      it(`is labeled "${label}"`, () => {
        expect(calculate().label).toBe(label);
      });
    },
  );

  describe.each(UNDEFINED_FORECAST_CASES)('$situation', ({ calculate, reason }) => {
    it('has value null', () => {
      expect(calculate().value).toBeNull();
    });

    it(`has reason ${reason}`, () => {
      expect(calculate().reason).toBe(reason);
    });
  });

  describe('Variances stay defined when the indices are not', () => {
    it('SV equals EV (100) when PV = 0 and EV > 0', () => {
      expect(calculateActivityIndicators(STARTED_AHEAD_OF_PLAN).scheduleVariance).toBe(100);
    });

    it('SV is reported as 0 when it rounds to zero (EV 0.004, PV 0)', () => {
      const activity = buildActivity({
        budgetAtCompletion: 0.4,
        plannedPercent: 0,
        actualPercent: 1,
        actualCost: 0.004,
      });

      expect(calculateActivityIndicators(activity).scheduleVariance).toBe(0);
    });

    it('CV equals EV (500) when AC = 0', () => {
      expect(calculateActivityIndicators(WORK_WITHOUT_RECORDED_COST).costVariance).toBe(500);
    });
  });

  describe('Project without activities vs project whose activities have PV = 0 and EV = 0 (deliberately different decisions)', () => {
    const withoutActivities = calculateProjectIndicators([]).schedulePerformanceIndex;
    const nothingPlannedNorDone = calculateProjectIndicators([
      NOTHING_PLANNED_NOTHING_DONE,
      buildActivity({ id: 'b', plannedPercent: 0, actualPercent: 0, actualCost: 0 }),
    ]).schedulePerformanceIndex;

    it('reports NOT_APPLICABLE without activities but ON_SCHEDULE (SV sign rule) with activities', () => {
      expect([withoutActivities.status, nothingPlannedNorDone.status]).toEqual([
        SchedulePerformanceStatus.NOT_APPLICABLE,
        SchedulePerformanceStatus.ON_SCHEDULE,
      ]);
    });

    it('explains the null SPI with NO_ACTIVITIES without activities but NO_PLANNED_VALUE with activities', () => {
      expect([withoutActivities.reason, nothingPlannedNorDone.reason]).toEqual([
        UndefinedIndicatorReason.NO_ACTIVITIES,
        UndefinedIndicatorReason.NO_PLANNED_VALUE,
      ]);
    });
  });

  describe('Project EAC when one activity has AC = 0 but the project ΣAC > 0 (argument for D-009)', () => {
    const activities = [
      buildActivity({
        id: 'started',
        budgetAtCompletion: 1000,
        actualPercent: 50,
        actualCost: 400,
      }),
      NOT_STARTED_WITHOUT_COST,
    ];

    it('the activity without cost has no EAC (null, NO_ACTUAL_COST)', () => {
      const activityEac =
        calculateActivityIndicators(NOT_STARTED_WITHOUT_COST).estimateAtCompletion;

      expect([activityEac.value, activityEac.reason]).toEqual([
        null,
        UndefinedIndicatorReason.NO_ACTUAL_COST,
      ]);
    });

    it('the project EAC is still defined: ΣBAC 2000 / project CPI (500 / 400 = 1.25) = 1600', () => {
      expect(calculateProjectIndicators(activities).estimateAtCompletion.value).toBe(1600);
    });

    it('the project EAC has no undefined-indicator reason', () => {
      expect(calculateProjectIndicators(activities).estimateAtCompletion.reason).toBeNull();
    });
  });

  describe('Project without activities', () => {
    it.each([
      'budgetAtCompletion',
      'plannedValue',
      'earnedValue',
      'actualCost',
      'costVariance',
      'scheduleVariance',
    ] as const)('%s is 0, because a sum over no activities is defined', (indicator) => {
      expect(calculateProjectIndicators([])[indicator]).toBe(0);
    });
  });
});
