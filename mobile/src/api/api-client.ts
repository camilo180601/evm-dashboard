import type {
  ActivityInput,
  CreateActivityRequest,
  CreateProjectRequest,
  ProjectIndicatorsResponse,
  ProjectResponse,
  ProjectSummary,
  UpdateActivityRequest,
  UpdateProjectRequest,
} from '@evm-dashboard/contracts';
import { errorFromResponse, networkError } from './api-error';

const HTTP_NO_CONTENT = 204;
const JSON_HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };

enum HttpMethod {
  GET = 'GET',
  POST = 'POST',
  PATCH = 'PATCH',
  DELETE = 'DELETE',
}

/** Every call of the public API of projects-service. The app never calculates EVM. */
export interface ApiClient {
  listProjects(): Promise<ProjectSummary[]>;
  getProject(projectId: string): Promise<ProjectResponse>;
  createProject(project: CreateProjectRequest): Promise<ProjectResponse>;
  updateProject(projectId: string, changes: UpdateProjectRequest): Promise<ProjectResponse>;
  deleteProject(projectId: string): Promise<void>;
  createActivity(projectId: string, activity: CreateActivityRequest): Promise<ActivityInput>;
  updateActivity(
    projectId: string,
    activityId: string,
    changes: UpdateActivityRequest,
  ): Promise<ActivityInput>;
  deleteActivity(projectId: string, activityId: string): Promise<void>;
  getIndicators(projectId: string): Promise<ProjectIndicatorsResponse>;
}

const projectPath = (projectId: string) => `/projects/${encodeURIComponent(projectId)}`;
const activityPath = (projectId: string, activityId: string) =>
  `${projectPath(projectId)}/activities/${encodeURIComponent(activityId)}`;

export function createApiClient(baseUrl: string, fetchFn: typeof fetch = fetch): ApiClient {
  async function request<T>(method: HttpMethod, path: string, body?: object): Promise<T> {
    let response: Response;
    try {
      response = await fetchFn(`${baseUrl}${path}`, {
        method,
        headers: JSON_HEADERS,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    } catch {
      throw networkError();
    }
    if (!response.ok) {
      throw await errorFromResponse(response);
    }
    return (response.status === HTTP_NO_CONTENT ? undefined : await response.json()) as T;
  }

  return {
    listProjects: () => request(HttpMethod.GET, '/projects'),
    getProject: (projectId) => request(HttpMethod.GET, projectPath(projectId)),
    createProject: (project) => request(HttpMethod.POST, '/projects', project),
    updateProject: (projectId, changes) =>
      request(HttpMethod.PATCH, projectPath(projectId), changes),
    deleteProject: (projectId) => request(HttpMethod.DELETE, projectPath(projectId)),
    createActivity: (projectId, activity) =>
      request(HttpMethod.POST, `${projectPath(projectId)}/activities`, activity),
    updateActivity: (projectId, activityId, changes) =>
      request(HttpMethod.PATCH, activityPath(projectId, activityId), changes),
    deleteActivity: (projectId, activityId) =>
      request(HttpMethod.DELETE, activityPath(projectId, activityId)),
    getIndicators: (projectId) => request(HttpMethod.GET, `${projectPath(projectId)}/indicators`),
  };
}
