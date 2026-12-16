import { act, renderHook, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import type { ApiClient } from '../api/api-client';
import { ApiClientProvider } from '../api/api-client-context';
import { ApiError } from '../api/api-error';
import { INDICATORS, PROJECT, PROJECT_SUMMARY } from '../test-support/fixtures';
import { useIndicators, useProject, useProjects } from './use-projects';

function fakeClient(overrides: Partial<ApiClient>): ApiClient {
  const notUsed = () => Promise.reject(new Error('Not used in this test'));
  return {
    listProjects: notUsed,
    getProject: notUsed,
    createProject: notUsed,
    updateProject: notUsed,
    deleteProject: notUsed,
    createActivity: notUsed,
    updateActivity: notUsed,
    deleteActivity: notUsed,
    getIndicators: notUsed,
    ...overrides,
  };
}

function withClient(client: ApiClient) {
  return ({ children }: Readonly<{ children: ReactNode }>) => (
    <ApiClientProvider client={client}>{children}</ApiClientProvider>
  );
}

describe('useProjects', () => {
  it('lists the projects through the client of the context', async () => {
    const listProjects = jest.fn(() => Promise.resolve([PROJECT_SUMMARY]));
    const { result } = await renderHook(() => useProjects(), {
      wrapper: withClient(fakeClient({ listProjects })),
    });

    await waitFor(() => expect(result.current.data).toEqual([PROJECT_SUMMARY]));
    expect(listProjects).toHaveBeenCalledTimes(1);
  });
});

describe('useProject', () => {
  it('loads nothing while no project is selected', async () => {
    const getProject = jest.fn(() => Promise.resolve(PROJECT));
    const { result } = await renderHook(() => useProject(null), {
      wrapper: withClient(fakeClient({ getProject })),
    });

    expect(result.current).toMatchObject({ data: null, loading: false });
    expect(getProject).not.toHaveBeenCalled();
  });

  it('loads the selected project once per render cycle', async () => {
    const getProject = jest.fn(() => Promise.resolve(PROJECT));
    const { result } = await renderHook(() => useProject(PROJECT.id), {
      wrapper: withClient(fakeClient({ getProject })),
    });

    await waitFor(() => expect(result.current.data).toEqual(PROJECT));
    expect(getProject).toHaveBeenCalledTimes(1);
    expect(getProject).toHaveBeenCalledWith(PROJECT.id);
  });
});

describe('useIndicators', () => {
  it('loads nothing while no project is selected', async () => {
    const getIndicators = jest.fn(() => Promise.resolve(INDICATORS));
    const { result } = await renderHook(() => useIndicators(null), {
      wrapper: withClient(fakeClient({ getIndicators })),
    });

    expect(result.current).toMatchObject({ data: null, loading: false });
    expect(getIndicators).not.toHaveBeenCalled();
  });

  it('loads the indicators again on reload, as after saving a change (D-010)', async () => {
    const getIndicators = jest.fn(() => Promise.resolve(INDICATORS));
    const { result } = await renderHook(() => useIndicators(PROJECT.id), {
      wrapper: withClient(fakeClient({ getIndicators })),
    });
    await waitFor(() => expect(result.current.data).toEqual(INDICATORS));

    await act(() => {
      result.current.reload();
    });

    await waitFor(() => expect(getIndicators).toHaveBeenCalledTimes(2));
  });

  it('exposes a 503 as service unavailable', async () => {
    const getIndicators = jest.fn(() => Promise.reject(new ApiError(503, ['No disponible'])));
    const { result } = await renderHook(() => useIndicators(PROJECT.id), {
      wrapper: withClient(fakeClient({ getIndicators })),
    });

    await waitFor(() => expect(result.current.error?.isServiceUnavailable).toBe(true));
  });
});
