import type { ActivityInput, EvmIndicators, ProjectIndicators } from './evm-calculation';

/**
 * Public REST API of projects-service (D-029). Its DTOs implement these interfaces and the app
 * imports them, so the compiler catches any drift between the API and its client.
 */

/** Activity inputs without the id, which the database assigns. */
export type CreateActivityRequest = Omit<ActivityInput, 'id'>;

/** Only the fields sent are changed; none may be null. */
export type UpdateActivityRequest = Partial<CreateActivityRequest>;

export interface CreateProjectRequest {
  name: string;
  /** null clears it. */
  description?: string | null;
  /** Status (cut-off) date, YYYY-MM-DD (D-004). */
  statusDate: string;
}

/** Only the fields sent are changed; name and statusDate may not be null. */
export type UpdateProjectRequest = Partial<CreateProjectRequest>;

export interface ProjectBase {
  id: string;
  name: string;
  description: string | null;
  statusDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectResponse extends ProjectBase {
  activities: ActivityInput[];
}

export interface ProjectSummary extends ProjectBase {
  activityCount: number;
}

export interface ActivityWithIndicators extends ActivityInput {
  indicators: EvmIndicators;
}

export interface ProjectIndicatorsResponse {
  projectId: string;
  statusDate: string;
  activities: ActivityWithIndicators[];
  project: ProjectIndicators;
}

/** Standard NestJS error body (D-019). */
export interface ErrorResponse {
  statusCode: number;
  message: string | string[];
  error: string;
}

/**
 * A 400 of projects-service: the standard body plus the Spanish messages of each field that
 * failed, keyed by its name (D-031). Absent when the 400 is not about the body, such as a
 * malformed id.
 */
export interface ValidationErrorResponse extends ErrorResponse {
  errors?: Record<string, string[]>;
}
