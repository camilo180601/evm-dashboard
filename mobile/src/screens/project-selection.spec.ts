import type { ProjectSummary } from '@evm-dashboard/contracts';
import type { Resource } from '../hooks/use-resource';
import { PROJECT_SUMMARY, SECOND_PROJECT_SUMMARY } from '../test-support/fixtures';
import { resolveSelection, withoutDeleted } from './project-selection';

const CREATED_ID = '6760f0c2a1b2c3d4e5f6071b';

function listOf(data: ProjectSummary[] | null, loading = false): Resource<ProjectSummary[]> {
  return { data, loading, error: null, reload: jest.fn() };
}

describe('resolveSelection', () => {
  const both = listOf([PROJECT_SUMMARY, SECOND_PROJECT_SUMMARY]);

  it('keeps the chosen project while it is listed', () => {
    expect(resolveSelection(both, SECOND_PROJECT_SUMMARY.id)).toBe(SECOND_PROJECT_SUMMARY.id);
  });

  it('falls back to the first project when nothing was chosen', () => {
    expect(resolveSelection(both, null)).toBe(PROJECT_SUMMARY.id);
  });

  it('falls back to the first project when the chosen one is no longer listed', () => {
    expect(resolveSelection(both, CREATED_ID)).toBe(PROJECT_SUMMARY.id);
  });

  it('keeps a project that was just created while the list reloads', () => {
    const reloading = listOf([PROJECT_SUMMARY], true);

    expect(resolveSelection(reloading, CREATED_ID)).toBe(CREATED_ID);
  });

  it('selects nothing when there are no projects', () => {
    expect(resolveSelection(listOf([]), null)).toBeNull();
    expect(resolveSelection(listOf(null, true), null)).toBeNull();
  });
});

describe('withoutDeleted', () => {
  it('hides the deleted projects', () => {
    const projects = listOf([PROJECT_SUMMARY, SECOND_PROJECT_SUMMARY]);

    expect(withoutDeleted(projects, new Set([PROJECT_SUMMARY.id])).data).toEqual([
      SECOND_PROJECT_SUMMARY,
    ]);
  });

  it('returns the same resource when there is nothing to hide', () => {
    const projects = listOf([PROJECT_SUMMARY]);
    const notLoaded = listOf(null, true);

    expect(withoutDeleted(projects, new Set())).toBe(projects);
    expect(withoutDeleted(notLoaded, new Set([PROJECT_SUMMARY.id]))).toBe(notLoaded);
  });
});
