import type {
  ProjectIndicatorsResponse,
  ProjectResponse,
  ProjectSummary,
} from '@evm-dashboard/contracts';
import { useCallback, useMemo } from 'react';
import { useApiClient } from '../api/api-client-context';
import { type Resource, useResource } from './use-resource';

export function useProjects(): Resource<ProjectSummary[]> {
  const client = useApiClient();
  return useResource(useCallback(() => client.listProjects(), [client]));
}

/** The selected project with the inputs of its activities; nothing loads while none is selected. */
export function useProject(projectId: string | null): Resource<ProjectResponse> {
  const client = useApiClient();
  const load = useMemo(
    () => (projectId === null ? null : () => client.getProject(projectId)),
    [client, projectId],
  );
  return useResource(load);
}

/** Indicators come from their own endpoint, so a 503 here leaves the project usable (D-018). */
export function useIndicators(projectId: string | null): Resource<ProjectIndicatorsResponse> {
  const client = useApiClient();
  const load = useMemo(
    () => (projectId === null ? null : () => client.getIndicators(projectId)),
    [client, projectId],
  );
  return useResource(load);
}
