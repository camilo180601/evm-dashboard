import { act, renderHook, waitFor } from '@testing-library/react-native';
import { ApiError, UNEXPECTED_ERROR_MESSAGE } from '../api/api-error';
import { useResource } from './use-resource';

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined;
  let reject: (reason: unknown) => void = () => undefined;
  const promise = new Promise<T>((onResolve, onReject) => {
    resolve = onResolve;
    reject = onReject;
  });
  return { promise, resolve, reject };
}

describe('useResource', () => {
  it('does nothing while there is no loader', async () => {
    const { result } = await renderHook(() => useResource(null));

    expect(result.current).toEqual({
      data: null,
      error: null,
      loading: false,
      reload: expect.any(Function) as unknown,
    });
  });

  it('is loading until the data arrives', async () => {
    const response = deferred<string>();
    const load = () => response.promise;
    const { result } = await renderHook(() => useResource(load));

    expect(result.current.loading).toBe(true);
    expect(result.current.data).toBeNull();

    await act(() => {
      response.resolve('proyecto');
    });

    expect(result.current).toMatchObject({ data: 'proyecto', error: null, loading: false });
  });

  it('exposes an ApiError when loading fails', async () => {
    const error = new ApiError(404, ['Project not found']);
    const load = () => Promise.reject(error);
    const { result } = await renderHook(() => useResource(load));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current).toMatchObject({ data: null, error });
  });

  it('wraps unexpected failures in an ApiError without status', async () => {
    const load = () => Promise.reject(new Error('boom'));
    const { result } = await renderHook(() => useResource(load));

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error?.status).toBeNull();
    expect(result.current.error?.messages).toEqual([UNEXPECTED_ERROR_MESSAGE]);
  });

  it('keeps the previous data visible while it reloads, then shows the new data', async () => {
    const responses = [deferred<number>(), deferred<number>()];
    let call = 0;
    const load = () => (responses[call++] as ReturnType<typeof deferred<number>>).promise;
    const { result } = await renderHook(() => useResource(load));
    await act(() => {
      responses[0]?.resolve(1);
    });

    await act(() => {
      result.current.reload();
    });

    expect(result.current).toMatchObject({ data: 1, loading: true });

    await act(() => {
      responses[1]?.resolve(2);
    });

    expect(result.current).toMatchObject({ data: 2, loading: false });
  });

  it('clears the data and the error when the loader changes', async () => {
    const first = () => Promise.resolve('primero');
    const second = deferred<string>();
    const { result, rerender } = await renderHook(
      ({ load }: { load: () => Promise<string> }) => useResource(load),
      { initialProps: { load: first } },
    );
    await waitFor(() => expect(result.current.data).toBe('primero'));

    await rerender({ load: () => second.promise });

    expect(result.current).toMatchObject({ data: null, error: null, loading: true });
  });

  it('discards a result that arrives after the loader changed', async () => {
    const stale = deferred<string>();
    const { result, rerender } = await renderHook(
      ({ load }: { load: () => Promise<string> }) => useResource(load),
      { initialProps: { load: () => stale.promise } },
    );
    const current = () => Promise.resolve('actual');
    await rerender({ load: current });
    await waitFor(() => expect(result.current.data).toBe('actual'));

    await act(() => {
      stale.resolve('viejo');
    });

    expect(result.current.data).toBe('actual');
  });

  it('hides a previous error while it retries', async () => {
    const attempts = [deferred<string>(), deferred<string>()];
    let call = 0;
    const load = () => (attempts[call++] as ReturnType<typeof deferred<string>>).promise;
    const { result } = await renderHook(() => useResource(load));
    await act(() => {
      attempts[0]?.reject(new ApiError(503, ['No disponible']));
    });
    expect(result.current.error?.status).toBe(503);

    await act(() => {
      result.current.reload();
    });

    expect(result.current).toMatchObject({ error: null, loading: true });

    await act(() => {
      attempts[1]?.resolve('ok');
    });

    expect(result.current).toMatchObject({ data: 'ok', error: null, loading: false });
  });
});
