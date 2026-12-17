import type { ValidationErrorResponse } from '@evm-dashboard/contracts';

const HTTP_BAD_REQUEST = 400;
const HTTP_NOT_FOUND = 404;
const HTTP_SERVICE_UNAVAILABLE = 503;

export const NETWORK_ERROR_MESSAGE = 'No se pudo conectar con el servidor. Revisa tu conexión.';
export const UNEXPECTED_ERROR_MESSAGE = 'El servidor respondió con un error inesperado.';

export type FieldErrors = Record<string, string[]>;

/**
 * Any failure talking to projects-service. status is null when no response arrived (network
 * failure); otherwise it is the HTTP status and messages are the ones the API returned (D-019).
 * fieldErrors holds the Spanish messages of each body field of a 400 (D-031).
 */
export class ApiError extends Error {
  constructor(
    readonly status: number | null,
    readonly messages: string[],
    readonly fieldErrors: FieldErrors = {},
  ) {
    super(messages.join('\n'));
    this.name = 'ApiError';
  }

  /** The indicators are unavailable but projects and activities still work (D-001, D-018). */
  get isServiceUnavailable(): boolean {
    return this.status === HTTP_SERVICE_UNAVAILABLE;
  }

  get isValidationError(): boolean {
    return this.status === HTTP_BAD_REQUEST;
  }

  get isNotFound(): boolean {
    return this.status === HTTP_NOT_FOUND;
  }
}

/**
 * The messages that no listed field shows, such as a network failure or a field the form does
 * not have, so the form can show them on top instead of losing them.
 */
export function generalMessages(error: ApiError, fields: readonly string[]): string[] {
  const shownByFields = new Set(fields.flatMap((field) => error.fieldErrors[field] ?? []));
  return error.messages.filter((message) => !shownByFields.has(message));
}

export function networkError(): ApiError {
  return new ApiError(null, [NETWORK_ERROR_MESSAGE]);
}

/** Builds the error from the standard body, or from the status alone when the body is not JSON. */
export async function errorFromResponse(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ValidationErrorResponse;
    const messages = Array.isArray(body.message) ? body.message : [body.message];
    return new ApiError(response.status, messages, body.errors);
  } catch {
    return new ApiError(response.status, [UNEXPECTED_ERROR_MESSAGE]);
  }
}

export function toApiError(error: unknown): ApiError {
  return error instanceof ApiError ? error : new ApiError(null, [UNEXPECTED_ERROR_MESSAGE]);
}
