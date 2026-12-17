import { UndefinedIndicatorReason } from '@evm-dashboard/contracts';
import { INDICATORS } from '../test-support/fixtures';
import { projectMetrics } from './project-metrics';

describe('projectMetrics', () => {
  it('formats the eight figures of the project in es-CO, in PMI order', () => {
    expect(
      projectMetrics(INDICATORS.project).map(({ abbreviation, value }) => [abbreviation, value]),
    ).toEqual([
      ['BAC', '10.000'],
      ['PV', '5.000'],
      ['EV', '6.000'],
      ['AC', '4.800'],
      ['CV', '1.200'],
      ['SV', '1.000'],
      ['EAC', '8.000'],
      ['VAC', '2.000'],
    ]);
  });

  it('keeps the sign of a negative variance and the decimals of a forecast', () => {
    const behind = {
      ...INDICATORS.project,
      costVariance: -3800,
      estimateAtCompletion: { value: 67862.07, label: null, reason: null, reasonLabel: null },
      varianceAtCompletion: { value: -7862.07, label: null, reason: null, reasonLabel: null },
    };

    const byAbbreviation = new Map(
      projectMetrics(behind).map((metric) => [metric.abbreviation, metric]),
    );
    expect(byAbbreviation.get('CV')?.value).toBe('-3.800');
    expect(byAbbreviation.get('EAC')?.value).toBe('67.862,07');
    expect(byAbbreviation.get('VAC')?.value).toBe('-7.862,07');
  });

  it('says "No aplica" with the reason of the API when a forecast has no value', () => {
    const withoutCost = {
      ...INDICATORS.project,
      estimateAtCompletion: {
        value: null,
        label: 'No aplica',
        reason: UndefinedIndicatorReason.NO_ACTUAL_COST,
        reasonLabel: 'Sin costo real (AC = 0)',
      },
    };

    expect(projectMetrics(withoutCost)[6]).toEqual({
      abbreviation: 'EAC',
      name: 'Estimado al completar',
      formula: 'BAC / CPI',
      value: 'No aplica',
      reason: 'Sin costo real (AC = 0)',
    });
  });
});
