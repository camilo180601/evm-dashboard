import { evmClientOptionsFrom } from '../src/evm-client/evm-client-options';

describe('evmClientOptionsFrom', () => {
  it('uses the local evm-service and a timeout of 3000 ms when nothing is configured', () => {
    expect(evmClientOptionsFrom({})).toEqual({
      baseUrl: 'http://localhost:3001',
      timeoutMs: 3000,
    });
  });

  it('reads EVM_SERVICE_URL and EVM_SERVICE_TIMEOUT_MS', () => {
    expect(
      evmClientOptionsFrom({
        EVM_SERVICE_URL: 'http://localhost:4001',
        EVM_SERVICE_TIMEOUT_MS: '1500',
      }),
    ).toEqual({ baseUrl: 'http://localhost:4001', timeoutMs: 1500 });
  });

  it.each(['abc', '0', '-5', '1.5', ''])(
    'refuses to start with EVM_SERVICE_TIMEOUT_MS "%s"',
    (timeout) => {
      expect(() => evmClientOptionsFrom({ EVM_SERVICE_TIMEOUT_MS: timeout })).toThrow(
        `EVM_SERVICE_TIMEOUT_MS must be a positive whole number of milliseconds, got "${timeout}"`,
      );
    },
  );
});
