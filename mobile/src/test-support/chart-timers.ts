import { userEvent } from '@testing-library/react-native';

/**
 * gifted-charts starts its label animation with a setTimeout it never clears. With real timers
 * it fires after Jest has torn the environment down and fails the run. Specs that draw the chart
 * call this to use fake timers and drop the pending ones after each test.
 */
export function discardChartTimers(): void {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.clearAllTimers();
    jest.useRealTimers();
  });
}

/** userEvent moves the fake clock forward for its own delays. */
export function setupUser() {
  return userEvent.setup({ advanceTimers: jest.advanceTimersByTime });
}
