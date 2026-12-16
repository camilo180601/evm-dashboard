import { formatIndex, formatMoney, formatPercent } from './formatters';

describe('formatMoney (es-CO, thousands separator and up to two decimals)', () => {
  it.each([
    [60000, '60.000'],
    [4800, '4.800'],
    [67862.07, '67.862,07'],
    [-7862.07, '-7.862,07'],
    [1234.5, '1.234,5'],
    [0.01, '0,01'],
    [0, '0'],
    [1000000, '1.000.000'],
  ])('formats %p as %p', (value, expected) => {
    expect(formatMoney(value)).toBe(expected);
  });
});

describe('formatIndex (es-CO, always two decimals with a decimal comma)', () => {
  it.each([
    [0.88, '0,88'],
    [1.25, '1,25'],
    [1.2, '1,20'],
    [1, '1,00'],
    [0, '0,00'],
    [0.97, '0,97'],
  ])('formats %p as %p', (value, expected) => {
    expect(formatIndex(value)).toBe(expected);
  });
});

describe('formatPercent (es-CO money format plus a non-breaking space and %)', () => {
  it.each([
    [50, '50 %'],
    [33.3, '33,3 %'],
    [100, '100 %'],
    [0, '0 %'],
  ])('formats %p as %p', (value, expected) => {
    expect(formatPercent(value)).toBe(expected);
  });
});
