import type { ProjectIndicatorsResponse } from '@evm-dashboard/contracts';
import type { Resource } from '../hooks/use-resource';
import { DESIGN, INDICATORS } from '../test-support/fixtures';
import { activityRows } from './activity-rows';

const TESTING = { ...DESIGN, id: '6760f0c2a1b2c3d4e5f6071c', name: 'Pruebas' };
const DESIGN_INDICATORS = INDICATORS.activities[0]?.indicators;

function indicatorsOf(
  data: ProjectIndicatorsResponse | null,
  loading = false,
): Resource<ProjectIndicatorsResponse> {
  return { data, loading, error: null, reload: jest.fn() };
}

describe('activityRows', () => {
  it('matches each activity with its indicators by id', () => {
    expect(activityRows([DESIGN], indicatorsOf(INDICATORS))).toEqual([
      { activity: DESIGN, indicators: DESIGN_INDICATORS },
    ]);
  });

  it('leaves without indicators an activity the last calculation did not include', () => {
    expect(activityRows([DESIGN, TESTING], indicatorsOf(INDICATORS))[1]).toEqual({
      activity: TESTING,
      indicators: null,
    });
  });

  it('shows no indicators while they are recalculated, so none is out of date', () => {
    expect(activityRows([DESIGN], indicatorsOf(INDICATORS, true))).toEqual([
      { activity: DESIGN, indicators: null },
    ]);
  });

  it('keeps every activity when the indicators could not be loaded', () => {
    expect(activityRows([DESIGN], indicatorsOf(null))).toEqual([
      { activity: DESIGN, indicators: null },
    ]);
  });
});
