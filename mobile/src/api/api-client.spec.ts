import { createApiClient } from './api-client';
import { ApiError, NETWORK_ERROR_MESSAGE, UNEXPECTED_ERROR_MESSAGE } from './api-error';
import { DESIGN, INDICATORS, PROJECT, PROJECT_SUMMARY } from '../test-support/fixtures';

const BASE_URL = 'http://api.test';
const JSON_HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('createApiClient', () => {
  const fetchFn = jest.fn<Promise<Response>, Parameters<typeof fetch>>();
  const client = createApiClient(BASE_URL, fetchFn);

  beforeEach(() => {
    fetchFn.mockReset();
  });

  describe('requests', () => {
    it.each([
      ['listProjects', () => client.listProjects(), 'GET', '/projects', undefined],
      [
        'getProject',
        () => client.getProject(PROJECT.id),
        'GET',
        `/projects/${PROJECT.id}`,
        undefined,
      ],
      [
        'createProject',
        () => client.createProject({ name: 'Nuevo', statusDate: '2026-12-15' }),
        'POST',
        '/projects',
        { name: 'Nuevo', statusDate: '2026-12-15' },
      ],
      [
        'updateProject',
        () => client.updateProject(PROJECT.id, { statusDate: '2026-12-31' }),
        'PATCH',
        `/projects/${PROJECT.id}`,
        { statusDate: '2026-12-31' },
      ],
      [
        'createActivity',
        () => client.createActivity(PROJECT.id, { ...DESIGN, name: 'Diseño' }),
        'POST',
        `/projects/${PROJECT.id}/activities`,
        { ...DESIGN },
      ],
      [
        'updateActivity',
        () => client.updateActivity(PROJECT.id, DESIGN.id, { actualCost: 5000 }),
        'PATCH',
        `/projects/${PROJECT.id}/activities/${DESIGN.id}`,
        { actualCost: 5000 },
      ],
      [
        'getIndicators',
        () => client.getIndicators(PROJECT.id),
        'GET',
        `/projects/${PROJECT.id}/indicators`,
        undefined,
      ],
    ])('%s sends %s %s', async (_name, call, method, path, body) => {
      fetchFn.mockResolvedValue(jsonResponse(200, {}));

      await call();

      expect(fetchFn).toHaveBeenCalledWith(`${BASE_URL}${path}`, {
        method,
        headers: JSON_HEADERS,
        body: body === undefined ? undefined : JSON.stringify(body),
      });
    });

    it('encodes the ids in the path', async () => {
      fetchFn.mockResolvedValue(jsonResponse(200, {}));

      await client.getProject('a/b');

      expect(fetchFn.mock.calls[0]?.[0]).toBe(`${BASE_URL}/projects/a%2Fb`);
    });
  });

  describe('responses', () => {
    it('returns the parsed body', async () => {
      fetchFn.mockResolvedValueOnce(jsonResponse(200, [PROJECT_SUMMARY]));
      fetchFn.mockResolvedValueOnce(jsonResponse(200, INDICATORS));

      expect(await client.listProjects()).toEqual([PROJECT_SUMMARY]);
      expect(await client.getIndicators(PROJECT.id)).toEqual(INDICATORS);
    });

    it.each([
      ['deleteProject', () => client.deleteProject(PROJECT.id), `/projects/${PROJECT.id}`],
      [
        'deleteActivity',
        () => client.deleteActivity(PROJECT.id, DESIGN.id),
        `/projects/${PROJECT.id}/activities/${DESIGN.id}`,
      ],
    ])('%s resolves without a body on 204', async (_name, call, path) => {
      fetchFn.mockResolvedValue(new Response(null, { status: 204 }));

      await expect(call()).resolves.toBeUndefined();
      expect(fetchFn).toHaveBeenCalledWith(`${BASE_URL}${path}`, {
        method: 'DELETE',
        headers: JSON_HEADERS,
        body: undefined,
      });
    });
  });

  describe('errors', () => {
    async function errorOf(promise: Promise<unknown>): Promise<ApiError> {
      try {
        await promise;
      } catch (error) {
        return error as ApiError;
      }
      throw new Error('The call did not fail');
    }

    it('turns a 400 into a validation error with every message of the API', async () => {
      fetchFn.mockResolvedValue(
        jsonResponse(400, {
          statusCode: 400,
          message: ['name should not be empty', 'actualCost must not be less than 0'],
          error: 'Bad Request',
        }),
      );

      const error = await errorOf(client.createActivity(PROJECT.id, DESIGN));

      expect(error).toBeInstanceOf(ApiError);
      expect(error.status).toBe(400);
      expect(error.messages).toEqual([
        'name should not be empty',
        'actualCost must not be less than 0',
      ]);
      expect(error.isValidationError).toBe(true);
      expect(error.isServiceUnavailable).toBe(false);
    });

    it('sends a number that could not be read as null, for the API to reject', async () => {
      fetchFn.mockResolvedValue(jsonResponse(201, DESIGN));

      await client.createActivity(PROJECT.id, { ...DESIGN, actualCost: Number.NaN });

      const [, init] = fetchFn.mock.calls[0] ?? [];
      expect(JSON.parse(init?.body as string)).toMatchObject({ actualCost: null });
    });

    it('keeps the messages of each field of a 400 (D-031)', async () => {
      fetchFn.mockResolvedValue(
        jsonResponse(400, {
          statusCode: 400,
          message: [
            'El nombre no puede estar vacío',
            'El costo real (AC) no puede ser menor que 0',
          ],
          error: 'Bad Request',
          errors: {
            name: ['El nombre no puede estar vacío'],
            actualCost: ['El costo real (AC) no puede ser menor que 0'],
          },
        }),
      );

      const error = await errorOf(client.createActivity(PROJECT.id, DESIGN));

      expect(error.fieldErrors).toEqual({
        name: ['El nombre no puede estar vacío'],
        actualCost: ['El costo real (AC) no puede ser menor que 0'],
      });
    });

    it('has no field errors when the 400 is not about the body', async () => {
      fetchFn.mockResolvedValue(
        jsonResponse(400, {
          statusCode: 400,
          message: 'El parámetro projectId debe ser un id hexadecimal de 24 caracteres',
          error: 'Bad Request',
        }),
      );

      const error = await errorOf(client.getProject('mal'));

      expect(error.fieldErrors).toEqual({});
    });

    it('turns a 404 into a not-found error with its single message', async () => {
      fetchFn.mockResolvedValue(
        jsonResponse(404, {
          statusCode: 404,
          message: `Project ${PROJECT.id} not found`,
          error: 'Not Found',
        }),
      );

      const error = await errorOf(client.getProject(PROJECT.id));

      expect(error.status).toBe(404);
      expect(error.messages).toEqual([`Project ${PROJECT.id} not found`]);
      expect(error.isNotFound).toBe(true);
    });

    it('marks a 503 of the indicators as service unavailable', async () => {
      fetchFn.mockResolvedValue(
        jsonResponse(503, {
          statusCode: 503,
          message: 'EVM indicators are temporarily unavailable',
          error: 'Service Unavailable',
        }),
      );

      const error = await errorOf(client.getIndicators(PROJECT.id));

      expect(error.status).toBe(503);
      expect(error.isServiceUnavailable).toBe(true);
      expect(error.isValidationError).toBe(false);
      expect(error.isNotFound).toBe(false);
    });

    it('keeps the status when the error body is not JSON', async () => {
      fetchFn.mockResolvedValue(new Response('Bad Gateway', { status: 502 }));

      const error = await errorOf(client.listProjects());

      expect(error.status).toBe(502);
      expect(error.messages).toEqual([UNEXPECTED_ERROR_MESSAGE]);
    });

    it('turns a network failure into an error without status', async () => {
      fetchFn.mockRejectedValue(new TypeError('Network request failed'));

      const error = await errorOf(client.listProjects());

      expect(error.status).toBeNull();
      expect(error.messages).toEqual([NETWORK_ERROR_MESSAGE]);
      expect(error.message).toBe(NETWORK_ERROR_MESSAGE);
    });
  });
});
