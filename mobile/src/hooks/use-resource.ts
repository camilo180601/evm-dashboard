import { useCallback, useEffect, useMemo, useState } from 'react';
import { type ApiError, toApiError } from '../api/api-error';

export interface Resource<T> {
  data: T | null;
  error: ApiError | null;
  loading: boolean;
  /** Loads again, for example right after a change is saved (D-010). */
  reload: () => void;
}

interface Settled<T> {
  load: () => Promise<T>;
  request: object;
  data: T | null;
  error: ApiError | null;
}

const NO_REQUEST = {};

/**
 * Loads data with a loader and exposes its state. A null loader means there is nothing to load,
 * such as when no project is selected. While reloading, the previous data stays visible; a result
 * that arrives after the loader changed is discarded.
 */
export function useResource<T>(load: (() => Promise<T>) | null): Resource<T> {
  const [version, setVersion] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);
  // A new object identifies each request: the loader and the reload count it was made with.
  const request = useMemo(() => (load === null ? NO_REQUEST : { version }), [load, version]);

  useEffect(() => {
    if (load === null) {
      return undefined;
    }
    let current = true;
    load().then(
      (data) => current && setSettled({ load, request, data, error: null }),
      (error: unknown) =>
        current && setSettled({ load, request, data: null, error: toApiError(error) }),
    );
    return () => {
      current = false;
    };
  }, [load, request]);

  const reload = useCallback(() => setVersion((count) => count + 1), []);
  const sameLoader = load !== null && settled?.load === load;

  return {
    data: sameLoader ? settled.data : null,
    error: sameLoader && settled.request === request ? settled.error : null,
    loading: load !== null && settled?.request !== request,
    reload,
  };
}
