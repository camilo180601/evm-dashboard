import { parseNumberInput, toNumberInput } from './number-input';

describe('parseNumberInput', () => {
  it.each([
    ['10000', 10000],
    ['10.000', 10000],
    ['1.234.567', 1234567],
    ['4.800,5', 4800.5],
    ['33,333', 33.333],
    ['0', 0],
    ['  60 ', 60],
    ['-5', -5],
  ])('reads "%s" as %d', (text, value) => {
    expect(parseNumberInput(text)).toBe(value);
  });

  it.each([[''], ['   '], ['abc'], ['10.5'], ['1,2,3'], ['10.00'], ['12a'], ['1e3']])(
    'leaves "%s" for the API to reject',
    (text) => {
      expect(parseNumberInput(text)).toBeNaN();
    },
  );
});

describe('toNumberInput', () => {
  it.each([
    [10000, '10000'],
    [4800.5, '4800,5'],
    [33.333, '33,333'],
    [0, '0'],
  ])('shows %d as "%s"', (value, text) => {
    expect(toNumberInput(value)).toBe(text);
  });

  it('round-trips every value without rounding', () => {
    expect(
      [10000, 4800.5, 33.333, 0.1].map((value) => parseNumberInput(toNumberInput(value))),
    ).toEqual([10000, 4800.5, 33.333, 0.1]);
  });
});
