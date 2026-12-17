import type { ProjectSummary } from '@evm-dashboard/contracts';
import type { Resource } from '../hooks/use-resource';

/**
 * The project shown: the one the user chose while it is listed, otherwise the first one. While
 * the list reloads, a chosen id is kept, so a project that was just created is not replaced by
 * the first of the previous list.
 */
export function resolveSelection(
  projects: Resource<ProjectSummary[]>,
  chosenId: string | null,
): string | null {
  const listed = projects.data ?? [];
  const chosenIsListed = listed.some(({ id }) => id === chosenId);
  if (chosenId !== null && (chosenIsListed || projects.loading)) {
    return chosenId;
  }
  return listed[0]?.id ?? null;
}

/** Hides the projects deleted in this session until the reloaded list no longer has them. */
export function withoutDeleted(
  projects: Resource<ProjectSummary[]>,
  deletedIds: ReadonlySet<string>,
): Resource<ProjectSummary[]> {
  if (projects.data === null || deletedIds.size === 0) {
    return projects;
  }
  return { ...projects, data: projects.data.filter(({ id }) => !deletedIds.has(id)) };
}
