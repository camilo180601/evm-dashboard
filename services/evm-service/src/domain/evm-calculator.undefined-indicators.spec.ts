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
  reasonLabel: string | null;
}

interface UndefinedForecastCase {
  situation: string;
  calculate: () => Forecast;
  reason: UndefinedIndicatorReason;
  reasonLabel: string;
}

const NO_ACTUAL_COST_LABEL = 'Sin costo real (AC = 0)';
const NO_PLANNED_VALUE_LABEL = 'Sin valor planificado (PV = 0)';
const NO_EARNED_VALUE_LABEL = 'Sin valor ganado frente al costo (CPI = 0)';
const NO_ACTIVITIES_LABEL = 'El proyecto no tiene actividades';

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
/** AC 0.004 is shown as 0,00 (D-033). */
const COST_SHOWN_AS_ZERO = buildActivity({ actualPercent: 50, actualCost: 0.004 });
/** EV 1 (0.1 % of 1000) / AC 500 = CPI 0.002, shown as 0,00 (D-033). */
const CPI_SHOWN_AS_ZERO = buildActivity({ actualPercent: 0.1, actualCost: 500 });
/** EV 5 (0.5 % of 1000) / AC 500 = CPI 0.01, the smallest CPI that is not shown as 0,00. */
const SMALLEST_CPI_SHOWN = buildActivity({ actualPercent: 0.5, actualCost: 500 });
/** PV 0.001 (0.0001 % of 1000) is shown as 0,00, while EV is 500 (D-033). */
const PLAN_SHOWN_AS_ZERO = buildActivity({ plannedPercent: 0.0001, actualPercent: 50 });

const UNDEFINED_INDEX_CASES: UndefinedIndexCase[] = [
  {
    situation: 'SPI when PV = 0 and EV > 0 (the activity started ahead of plan)',
    calculate: () => calculateActivityIndicators(STARTED_AHEAD_OF_PLAN).schedulePerformanceIndex,
    value: null,
    status: SchedulePerformanceStatus.AHEAD,
    reason: UndefinedIndicatorReason.NO_PLANNED_VALUE,
    label: 'Adelantado',
    reasonLabel: NO_PLANNED_VALUE_LABEL,
  },
  {
    situation: 'SPI when PV = 0 and EV = 0 (nothing planned, nothing done)',
    calculate: () =>
      calculateActivityIndicators(NOTHING_PLANNED_NOTHING_DONE).schedulePerformanceIndex,
    value: null,
    status: SchedulePerformanceStatus.ON_SCHEDULE,
    reason: UndefinedIndicatorReason.NO_PLANNED_VALUE,
    label: 'A tiempo',
    reasonLabel: NO_PLANNED_VALUE_LABEL,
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
    reasonLabel: NO_PLANNED_VALUE_LABEL,
  },
  {
    situation: 'CPI when AC = 0 and EV > 0 (cost not recorded yet)',
    calculate: () => calculateActivityIndicators(WORK_WITHOUT_RECORDED_COST).costPerformanceIndex,
    value: null,
    status: CostPerformanceStatus.NOT_APPLICABLE,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
    label: 'No aplica',
    reasonLabel: NO_ACTUAL_COST_LABEL,
  },
  {
    situation: 'CPI when AC = 0 and EV = 0 (activity not started)',
    calculate: () => calculateActivityIndicators(NOT_STARTED_WITHOUT_COST).costPerformanceIndex,
    value: null,
    status: CostPerformanceStatus.NOT_APPLICABLE,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
    label: 'No aplica',
    reasonLabel: NO_ACTUAL_COST_LABEL,
  },
  {
    situation: 'CPI when EV = 0 and AC > 0 (money spent, no progress)',
    calculate: () => calculateActivityIndicators(COST_WITHOUT_PROGRESS).costPerformanceIndex,
    value: 0,
    status: CostPerformanceStatus.OVER_BUDGET,
    reason: null,
    label: 'Sobre presupuesto',
    reasonLabel: null,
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
    reasonLabel: NO_ACTUAL_COST_LABEL,
  },
  {
    situation: 'Project SPI when nothing was planned but work was done',
    calculate: () => calculateProjectIndicators([STARTED_AHEAD_OF_PLAN]).schedulePerformanceIndex,
    value: null,
    status: SchedulePerformanceStatus.AHEAD,
    reason: UndefinedIndicatorReason.NO_PLANNED_VALUE,
    label: 'Adelantado',
    reasonLabel: NO_PLANNED_VALUE_LABEL,
  },
  {
    situation: 'Project CPI without activities',
    calculate: () => calculateProjectIndicators([]).costPerformanceIndex,
    value: null,
    status: CostPerformanceStatus.NOT_APPLICABLE,
    reason: UndefinedIndicatorReason.NO_ACTIVITIES,
    label: 'No aplica',
    reasonLabel: NO_ACTIVITIES_LABEL,
  },
  {
    situation: 'Project SPI without activities (NO_ACTIVITIES takes precedence over the SV rule)',
    calculate: () => calculateProjectIndicators([]).schedulePerformanceIndex,
    value: null,
    status: SchedulePerformanceStatus.NOT_APPLICABLE,
    reason: UndefinedIndicatorReason.NO_ACTIVITIES,
    label: 'No aplica',
    reasonLabel: NO_ACTIVITIES_LABEL,
  },
  {
    situation: 'CPI when AC is shown as 0 (AC 0.004): the same rule as AC = 0 (D-033)',
    calculate: () => calculateActivityIndicators(COST_SHOWN_AS_ZERO).costPerformanceIndex,
    value: null,
    status: CostPerformanceStatus.NOT_APPLICABLE,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
    label: 'No aplica',
    reasonLabel: NO_ACTUAL_COST_LABEL,
  },
  {
    situation: 'CPI 0.002 (EV 1 / AC 500), shown as 0',
    calculate: () => calculateActivityIndicators(CPI_SHOWN_AS_ZERO).costPerformanceIndex,
    value: 0,
    status: CostPerformanceStatus.OVER_BUDGET,
    reason: null,
    label: 'Sobre presupuesto',
    reasonLabel: null,
  },
  {
    situation: 'SPI when PV is shown as 0 (PV 0.001, EV 500): the rule of PV = 0 (D-033)',
    calculate: () => calculateActivityIndicators(PLAN_SHOWN_AS_ZERO).schedulePerformanceIndex,
    value: null,
    status: SchedulePerformanceStatus.AHEAD,
    reason: UndefinedIndicatorReason.NO_PLANNED_VALUE,
    label: 'Adelantado',
    reasonLabel: NO_PLANNED_VALUE_LABEL,
  },
];

const UNDEFINED_FORECAST_CASES: UndefinedForecastCase[] = [
  {
    situation: 'EAC when CPI = 0 (EV = 0 and AC > 0)',
    calculate: () => calculateActivityIndicators(COST_WITHOUT_PROGRESS).estimateAtCompletion,
    reason: UndefinedIndicatorReason.NO_EARNED_VALUE,
    reasonLabel: NO_EARNED_VALUE_LABEL,
  },
  {
    situation: 'VAC when CPI = 0 (EV = 0 and AC > 0)',
    calculate: () => calculateActivityIndicators(COST_WITHOUT_PROGRESS).varianceAtCompletion,
    reason: UndefinedIndicatorReason.NO_EARNED_VALUE,
    reasonLabel: NO_EARNED_VALUE_LABEL,
  },
  {
    situation: 'EAC when CPI is undefined (AC = 0)',
    calculate: () => calculateActivityIndicators(WORK_WITHOUT_RECORDED_COST).estimateAtCompletion,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
    reasonLabel: NO_ACTUAL_COST_LABEL,
  },
  {
    situation: 'VAC when CPI is undefined (AC = 0)',
    calculate: () => calculateActivityIndicators(WORK_WITHOUT_RECORDED_COST).varianceAtCompletion,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
    reasonLabel: NO_ACTUAL_COST_LABEL,
  },
  {
    situation: 'Project EAC without activities',
    calculate: () => calculateProjectIndicators([]).estimateAtCompletion,
    reason: UndefinedIndicatorReason.NO_ACTIVITIES,
    reasonLabel: NO_ACTIVITIES_LABEL,
  },
  {
    situation: 'Project VAC without activities',
    calculate: () => calculateProjectIndicators([]).varianceAtCompletion,
    reason: UndefinedIndicatorReason.NO_ACTIVITIES,
    reasonLabel: NO_ACTIVITIES_LABEL,
  },
  {
    situation: 'EAC when the CPI is shown as 0 (0.002), although EV > 0 (D-033)',
    calculate: () => calculateActivityIndicators(CPI_SHOWN_AS_ZERO).estimateAtCompletion,
    reason: UndefinedIndicatorReason.NO_EARNED_VALUE,
    reasonLabel: NO_EARNED_VALUE_LABEL,
  },
  {
    situation: 'VAC when the CPI is shown as 0 (0.002), although EV > 0 (D-033)',
    calculate: () => calculateActivityIndicators(CPI_SHOWN_AS_ZERO).varianceAtCompletion,
    reason: UndefinedIndicatorReason.NO_EARNED_VALUE,
    reasonLabel: NO_EARNED_VALUE_LABEL,
  },
  {
    situation: 'EAC when AC is shown as 0 (AC 0.004) (D-033)',
    calculate: () => calculateActivityIndicators(COST_SHOWN_AS_ZERO).estimateAtCompletion,
    reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
    reasonLabel: NO_ACTUAL_COST_LABEL,
  },
];

describe('Undefined indicators (D-006, table in docs/architecture.md)', () => {
  describe.each(UNDEFINED_INDEX_CASES)(
    '$situation',
    ({ calculate, value, status, reason, label, reasonLabel }) => {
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

      const shownReasonLabel = JSON.stringify(reasonLabel);

      it(`explains its reason as ${shownReasonLabel}`, () => {
        expect(calculate().reasonLabel).toBe(reasonLabel);
      });
    },
  );

  describe.each(UNDEFINED_FORECAST_CASES)('$situation', ({ calculate, reason, reasonLabel }) => {
    it('has value null', () => {
      expect(calculate().value).toBeNull();
    });

    it('is labeled "No aplica"', () => {
      expect(calculate().label).toBe('No aplica');
    });

    it(`has reason ${reason}`, () => {
      expect(calculate().reason).toBe(reason);
    });

    it(`explains its reason as "${reasonLabel}"`, () => {
      expect(calculate().reasonLabel).toBe(reasonLabel);
    });
  });

  describe('EAC with the smallest CPI that is not shown as 0 (EV 5 / AC 500 = 0.01)', () => {
    it('is defined: BAC 1000 / 0.01 = 100000, with no label nor reason', () => {
      expect(calculateActivityIndicators(SMALLEST_CPI_SHOWN).estimateAtCompletion).toEqual({
        value: 100000,
        label: null,
        reason: null,
        reasonLabel: null,
      });
    });

    it('gives VAC = 1000 − 100000 = −99000', () => {
      expect(calculateActivityIndicators(SMALLEST_CPI_SHOWN).varianceAtCompletion.value).toBe(
        -99000,
      );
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
