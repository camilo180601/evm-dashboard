import type { ReactNode } from 'react';
import type { ApiClient } from '../api/api-client';
import { ApiClientProvider } from '../api/api-client-context';

/** A client whose calls fail unless the test provides them. */
export function fakeClient(overrides: Partial<ApiClient>): ApiClient {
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

export function withClient(client: ApiClient) {
  return ({ children }: Readonly<{ children: ReactNode }>) => (
    <ApiClientProvider client={client}>{children}</ApiClientProvider>
  );
}
