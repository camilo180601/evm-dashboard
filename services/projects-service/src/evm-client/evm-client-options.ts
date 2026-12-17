export const EVM_CLIENT_OPTIONS = Symbol('EVM_CLIENT_OPTIONS');

export interface EvmClientOptions {
  baseUrl: string;
  timeoutMs: number;
}

const DEFAULT_EVM_SERVICE_URL = 'http://localhost:3001';
const DEFAULT_TIMEOUT_MS = 3000;

/**
 * Reads the options from the environment and refuses to start with a timeout that is not a
 * positive whole number of milliseconds. Otherwise every request would fail before reaching
 * evm-service and be logged as if evm-service had not responded (D-022).
 */
export function evmClientOptionsFrom(environment: NodeJS.ProcessEnv): EvmClientOptions {
  const configuredTimeout = environment.EVM_SERVICE_TIMEOUT_MS;
  const timeoutMs = Number(configuredTimeout ?? DEFAULT_TIMEOUT_MS);
  if (!Number.isSafeInteger(timeoutMs) || timeoutMs <= 0) {
    throw new Error(
      `EVM_SERVICE_TIMEOUT_MS must be a positive whole number of milliseconds, got "${configuredTimeout}"`,
    );
  }
  return { baseUrl: environment.EVM_SERVICE_URL ?? DEFAULT_EVM_SERVICE_URL, timeoutMs };
}
