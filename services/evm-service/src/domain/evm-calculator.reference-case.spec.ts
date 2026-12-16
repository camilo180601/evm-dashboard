import {
  type ActivityInput,
  CostPerformanceStatus,
  type EvmIndicators,
  SchedulePerformanceStatus,
} from '@evm-dashboard/contracts';
import {
  DESIGN_ACTIVITY,
  DEVELOPMENT_ACTIVITY,
  REFERENCE_CASE_ACTIVITIES,
  TESTING_ACTIVITY,
} from '../../test/fixtures/evm-activities';
import {
  type IndicatorName,
  type PerformanceIndexName,
  type ProjectIndicatorName,
  READ_INDICATOR,
  READ_PERFORMANCE_INDEX,
  READ_PROJECT_INDICATOR,
} from '../../test/fixtures/indicator-readers';
import {
  calculateActivityIndicators,
  calculateEvm,
  calculateProjectIndicators,
} from './evm-calculator';

interface ExpectedIndicator<TName> {
  indicator: TName;
  formula: string;
  expected: number;
}

interface ExpectedActivity {
  description: string;
  activity: ActivityInput;
  rows: ExpectedIndicator<IndicatorName>[];
}

const EXPECTED_ACTIVITIES: ExpectedActivity[] = [
  {
    description: 'Design (BAC 10000, planned 50 %, actual 60 %, AC 4800): ahead and under budget',
    activity: DESIGN_ACTIVITY,
    rows: [
      { indicator: 'PV', formula: '0.50 × 10000', expected: 5000 },
      { indicator: 'EV', formula: '0.60 × 10000', expected: 6000 },
      { indicator: 'CV', formula: '6000 − 4800', expected: 1200 },
      { indicator: 'SV', formula: '6000 − 5000', expected: 1000 },
      { indicator: 'CPI', formula: '6000 / 4800', expected: 1.25 },
      { indicator: 'SPI', formula: '6000 / 5000', expected: 1.2 },
      { indicator: 'EAC', formula: '10000 / 1.25', expected: 8000 },
      { indicator: 'VAC', formula: '10000 − 8000', expected: 2000 },
    ],
  },
  {
    description:
      'Development (BAC 20000, planned 50 %, actual 40 %, AC 8000): behind schedule, on budget',
    activity: DEVELOPMENT_ACTIVITY,
    rows: [
      { indicator: 'PV', formula: '0.50 × 20000', expected: 10000 },
      { indicator: 'EV', formula: '0.40 × 20000', expected: 8000 },
      { indicator: 'CV', formula: '8000 − 8000', expected: 0 },
      { indicator: 'SV', formula: '8000 − 10000', expected: -2000 },
      { indicator: 'CPI', formula: '8000 / 8000', expected: 1 },
      { indicator: 'SPI', formula: '8000 / 10000', expected: 0.8 },
      { indicator: 'EAC', formula: '20000 / 1', expected: 20000 },
      { indicator: 'VAC', formula: '20000 − 20000', expected: 0 },
    ],
  },
  {
    description:
      'Testing (BAC 30000, planned 50 %, actual 50 %, AC 20000): on schedule, over budget',
    activity: TESTING_ACTIVITY,
    rows: [
      { indicator: 'PV', formula: '0.50 × 30000', expected: 15000 },
      { indicator: 'EV', formula: '0.50 × 30000', expected: 15000 },
      { indicator: 'CV', formula: '15000 − 20000', expected: -5000 },
      { indicator: 'SV', formula: '15000 − 15000', expected: 0 },
      { indicator: 'CPI', formula: '15000 / 20000', expected: 0.75 },
      { indicator: 'SPI', formula: '15000 / 15000', expected: 1 },
      { indicator: 'EAC', formula: '30000 / 0.75', expected: 40000 },
      { indicator: 'VAC', formula: '30000 − 40000', expected: -10000 },
    ],
  },
];

const EXPECTED_PROJECT: ExpectedIndicator<ProjectIndicatorName>[] = [
  { indicator: 'BAC', formula: '10000 + 20000 + 30000', expected: 60000 },
  { indicator: 'PV', formula: '5000 + 10000 + 15000', expected: 30000 },
  { indicator: 'EV', formula: '6000 + 8000 + 15000', expected: 29000 },
  { indicator: 'AC', formula: '4800 + 8000 + 20000', expected: 32800 },
  { indicator: 'CV', formula: '29000 − 32800', expected: -3800 },
  { indicator: 'SV', formula: '29000 − 30000', expected: -1000 },
  { indicator: 'CPI', formula: '29000 / 32800 ≈ 0.884146, rounded', expected: 0.88 },
  { indicator: 'SPI', formula: '29000 / 30000 ≈ 0.966667, rounded', expected: 0.97 },
  {
    indicator: 'EAC',
    formula: '60000 / 0.884146… with the unrounded CPI, not ΣEAC = 68000 (D-009)',
    expected: 67862.07,
  },
  { indicator: 'VAC', formula: '60000 − 67862.068966…, rounded', expected: -7862.07 },
];

type ReferenceScope = 'Design' | 'Development' | 'Testing' | 'Project';

const CALCULATE_SCOPE: Record<ReferenceScope, () => EvmIndicators> = {
  Design: () => calculateActivityIndicators(DESIGN_ACTIVITY),
  Development: () => calculateActivityIndicators(DEVELOPMENT_ACTIVITY),
  Testing: () => calculateActivityIndicators(TESTING_ACTIVITY),
  Project: () => calculateProjectIndicators(REFERENCE_CASE_ACTIVITIES),
};

interface ExpectedInterpretation {
  scope: ReferenceScope;
  index: PerformanceIndexName;
  status: CostPerformanceStatus | SchedulePerformanceStatus;
  label: string;
}

const EXPECTED_INTERPRETATIONS: ExpectedInterpretation[] = [
  {
    scope: 'Design',
    index: 'CPI',
    status: CostPerformanceStatus.UNDER_BUDGET,
    label: 'Bajo presupuesto',
  },
  { scope: 'Design', index: 'SPI', status: SchedulePerformanceStatus.AHEAD, label: 'Adelantado' },
  {
    scope: 'Development',
    index: 'CPI',
    status: CostPerformanceStatus.ON_BUDGET,
    label: 'En presupuesto',
  },
  {
    scope: 'Development',
    index: 'SPI',
    status: SchedulePerformanceStatus.BEHIND,
    label: 'Atrasado',
  },
  {
    scope: 'Testing',
    index: 'CPI',
    status: CostPerformanceStatus.OVER_BUDGET,
    label: 'Sobre presupuesto',
  },
  {
    scope: 'Testing',
    index: 'SPI',
    status: SchedulePerformanceStatus.ON_SCHEDULE,
    label: 'A tiempo',
  },
  {
    scope: 'Project',
    index: 'CPI',
    status: CostPerformanceStatus.OVER_BUDGET,
    label: 'Sobre presupuesto',
  },
  { scope: 'Project', index: 'SPI', status: SchedulePerformanceStatus.BEHIND, label: 'Atrasado' },
];

describe('EVM calculation of the reference case (docs/evm/reference-case.md)', () => {
  describe.each(EXPECTED_ACTIVITIES)('$description', ({ activity, rows }) => {
    it.each(rows)('$indicator = $expected ($formula)', ({ indicator, expected }) => {
      expect(READ_INDICATOR[indicator](calculateActivityIndicators(activity))).toBe(expected);
    });
  });

  describe('Project consolidated by sums', () => {
    it.each(EXPECTED_PROJECT)('$indicator = $expected ($formula)', ({ indicator, expected }) => {
      const project = calculateProjectIndicators(REFERENCE_CASE_ACTIVITIES);

      expect(READ_PROJECT_INDICATOR[indicator](project)).toBe(expected);
    });
  });

  describe('Interpretation of CPI and SPI', () => {
    it.each(EXPECTED_INTERPRETATIONS)(
      '$scope $index status is $status',
      ({ scope, index, status }) => {
        expect(READ_PERFORMANCE_INDEX[index](CALCULATE_SCOPE[scope]()).status).toBe(status);
      },
    );

    it.each(EXPECTED_INTERPRETATIONS)(
      '$scope $index is labeled "$label"',
      ({ scope, index, label }) => {
        expect(READ_PERFORMANCE_INDEX[index](CALCULATE_SCOPE[scope]()).label).toBe(label);
      },
    );

    it.each(EXPECTED_INTERPRETATIONS)(
      '$scope $index has no undefined-indicator reason',
      ({ scope, index }) => {
        expect(READ_PERFORMANCE_INDEX[index](CALCULATE_SCOPE[scope]()).reason).toBeNull();
      },
    );
  });

  describe('calculateEvm', () => {
    it('returns the indicators of every activity in input order, identified by id', () => {
      const result = calculateEvm(REFERENCE_CASE_ACTIVITIES);

      expect(result.activities.map((activity) => activity.id)).toEqual([
        'design',
        'development',
        'testing',
      ]);
    });

    it('returns, for each activity, the same indicators as calculateActivityIndicators', () => {
      const result = calculateEvm(REFERENCE_CASE_ACTIVITIES);

      expect(result.activities).toEqual(REFERENCE_CASE_ACTIVITIES.map(calculateActivityIndicators));
    });

    it('returns the same project indicators as calculateProjectIndicators', () => {
      const result = calculateEvm(REFERENCE_CASE_ACTIVITIES);

      expect(result.project).toEqual(calculateProjectIndicators(REFERENCE_CASE_ACTIVITIES));
    });
  });
});
