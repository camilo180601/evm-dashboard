import { useCallback, useState } from 'react';
import { type ApiError, toApiError } from '../api/api-error';

export interface Action<TArgs extends unknown[]> {
  /** Runs the action; resolves to true when it succeeded. Failures are kept in error. */
  run: (...args: TArgs) => Promise<boolean>;
  pending: boolean;
  error: ApiError | null;
  reset: () => void;
}

/** State of a write to the API, such as saving or deleting, for buttons and messages. */
export function useAction<TArgs extends unknown[]>(
  action: (...args: TArgs) => Promise<unknown>,
): Action<TArgs> {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  const run = useCallback(
    async (...args: TArgs) => {
      setPending(true);
      setError(null);
      try {
        await action(...args);
        return true;
      } catch (failure) {
        setError(toApiError(failure));
        return false;
      } finally {
        setPending(false);
      }
    },
    [action],
  );

  const reset = useCallback(() => setError(null), []);

  return { run, pending, error, reset };
}
