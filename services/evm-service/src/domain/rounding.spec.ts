import { roundToDecimals } from './rounding';

const TWO_DECIMALS = 2;

describe('roundToDecimals (D-007)', () => {
  it.each([
    { value: 0.884146, expected: 0.88, reason: 'drops digits below the second decimal' },
    { value: 0.966667, expected: 0.97, reason: 'rounds up when the third decimal is above 5' },
    {
      value: 1.005,
      expected: 1.01,
      reason: 'rounds half away from zero although 1.005 is stored as 1.00499…',
    },
    {
      value: 2.675,
      expected: 2.68,
      reason: 'rounds half away from zero although 2.675 is stored as 2.67499…',
    },
    {
      value: -0.125,
      expected: -0.13,
      reason: 'rounds negative halves away from zero (Math.round gives −0.12)',
    },
    { value: -7862.0689655, expected: -7862.07, reason: 'rounds negative values by magnitude' },
    { value: 67862.07, expected: 67862.07, reason: 'keeps values that already have two decimals' },
    { value: 12345, expected: 12345, reason: 'keeps integers' },
  ])('$value → $expected: $reason', ({ value, expected }) => {
    expect(roundToDecimals(value, TWO_DECIMALS)).toBe(expected);
  });

  it('rounds values that JavaScript prints in exponent notation: 1e-9 → 0', () => {
    expect(roundToDecimals(1e-9, TWO_DECIMALS)).toBe(0);
  });

  it('returns 0, never −0, when a small negative value rounds to zero', () => {
    expect(roundToDecimals(-0.001, TWO_DECIMALS)).toBe(0);
  });
});
