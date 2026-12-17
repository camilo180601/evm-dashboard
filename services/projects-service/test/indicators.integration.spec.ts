import { HttpStatus, Logger } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import type {
  ActivityResponseDto,
  ProjectResponseDto,
} from '../src/projects/dto/project-response.dto';
import {
  DESIGN_INDICATORS,
  DEVELOPMENT_INDICATORS,
  EMPTY_PROJECT_INDICATORS,
  REFERENCE_ACTIVITIES,
  REFERENCE_PROJECT,
  REFERENCE_PROJECT_INDICATORS,
  TESTING_INDICATORS,
  toCreateActivityRequest,
} from '@evm-dashboard/reference-case';
import { createTestApp, type TestApp } from './support/create-test-app';
import { EvmServiceStub, referenceCaseResult, sendJson } from './support/evm-service-stub';

const STATUS_DATE = REFERENCE_PROJECT.statusDate;
const TIMEOUT_MS = '200';
const UNKNOWN_PROJECT_ID = '6760f0c2a1b2c3d4e5f60718';
const UNAVAILABLE_BODY = {
  statusCode: HttpStatus.SERVICE_UNAVAILABLE,
  message:
    'Los indicadores no están disponibles porque el servicio de cálculo no respondió. Intenta de nuevo en unos momentos.',
  error: 'Service Unavailable',
};
const INTERNAL_ERROR_BODY = {
  statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
  message: 'No se pudieron calcular los indicadores por un error interno.',
  error: 'Internal Server Error',
};

describe('GET /projects/:projectId/indicators', () => {
  const stub = new EvmServiceStub();
  let testApp: TestApp;
  let projectId: string;

  const api = () => request(testApp.app.getHttpServer());
  const indicatorsPath = (id = projectId) => `/projects/${id}/indicators`;

  async function createProject(): Promise<void> {
    const response = await api()
      .post('/projects')
      .send({ name: REFERENCE_PROJECT.name, statusDate: STATUS_DATE });
    projectId = (response.body as ProjectResponseDto).id;
  }

  async function addReferenceActivities(): Promise<ActivityResponseDto[]> {
    const created: ActivityResponseDto[] = [];
    for (const activity of REFERENCE_ACTIVITIES) {
      const response = await api()
        .post(`/projects/${projectId}/activities`)
        .send(toCreateActivityRequest(activity));
      created.push(response.body as ActivityResponseDto);
    }
    return created;
  }

  beforeAll(async () => {
    await stub.start();
    process.env.EVM_SERVICE_URL = stub.url;
    process.env.EVM_SERVICE_TIMEOUT_MS = TIMEOUT_MS;
    testApp = await createTestApp('indicators');
  });

  beforeEach(async () => {
    stub.reset();
    await testApp.clearDatabase();
    await createProject();
    jest.spyOn(Logger.prototype, 'error').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await testApp.close();
    await stub.stop();
  });

  it('responds 200 with the reference case indicators per activity and for the project', async () => {
    const [design, development, testing] = await addReferenceActivities();

    const response = await api().get(indicatorsPath());

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toEqual({
      projectId,
      statusDate: STATUS_DATE,
      activities: [
        { ...design, indicators: DESIGN_INDICATORS },
        { ...development, indicators: DEVELOPMENT_INDICATORS },
        { ...testing, indicators: TESTING_INDICATORS },
      ],
      project: REFERENCE_PROJECT_INDICATORS,
    });
  });

  it('sends evm-service the stored inputs of every activity, in project order', async () => {
    const activities = await addReferenceActivities();

    await api().get(indicatorsPath());

    expect(stub.requests).toHaveLength(1);
    expect(stub.requests[0]?.body).toEqual({ activities });
  });

  it('calculates on every read, so a change shows up in the next read (D-010)', async () => {
    const [design] = await addReferenceActivities();
    await api().get(indicatorsPath());

    await api().patch(`/projects/${projectId}/activities/${design?.id}`).send({ actualCost: 5000 });
    await api().get(indicatorsPath());

    expect(stub.requests).toHaveLength(2);
    expect(stub.requests[1]?.body.activities[0]).toEqual({ ...design, actualCost: 5000 });
  });

  it('responds 200 with no activities and the NO_ACTIVITIES project for an empty project', async () => {
    const response = await api().get(indicatorsPath());

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toEqual({
      projectId,
      statusDate: STATUS_DATE,
      activities: [],
      project: EMPTY_PROJECT_INDICATORS,
    });
    expect(stub.requests[0]?.body).toEqual({ activities: [] });
  });

  it('responds 404 without calling evm-service when the project does not exist', async () => {
    const response = await api().get(indicatorsPath(UNKNOWN_PROJECT_ID));

    expect(response.status).toBe(HttpStatus.NOT_FOUND);
    expect(response.body).toEqual({
      statusCode: HttpStatus.NOT_FOUND,
      message: `No existe un proyecto con el id ${UNKNOWN_PROJECT_ID}`,
      error: 'Not Found',
    });
    expect(stub.requests).toEqual([]);
  });

  it('responds 400 naming the parameter when the project id is malformed', async () => {
    const response = await api().get(indicatorsPath('not-an-id'));

    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
    expect(response.body).toEqual({
      statusCode: HttpStatus.BAD_REQUEST,
      message: 'El parámetro projectId debe ser un id hexadecimal de 24 caracteres',
      error: 'Bad Request',
    });
  });

  describe('when evm-service is unavailable', () => {
    it('responds 503 when evm-service fails with a 5xx', async () => {
      await addReferenceActivities();
      stub.respondWith((_request, response) => sendJson(response, 500, { message: 'boom' }));

      const response = await api().get(indicatorsPath());

      expect(response.status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
      expect(response.body).toEqual(UNAVAILABLE_BODY);
    });

    it('responds 503 when evm-service closes the connection', async () => {
      stub.respondWith((_request, response) => {
        response.socket?.destroy();
      });

      const response = await api().get(indicatorsPath());

      expect(response.status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
      expect(response.body).toEqual(UNAVAILABLE_BODY);
    });

    it('responds 503 when evm-service exceeds EVM_SERVICE_TIMEOUT_MS', async () => {
      stub.respondWith(() => undefined);

      const response = await api().get(indicatorsPath());

      expect(response.status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
      expect(response.body).toEqual(UNAVAILABLE_BODY);
    });

    it('keeps the projects CRUD working, because only the indicators depend on it (D-018)', async () => {
      stub.respondWith((_request, response) => sendJson(response, 503, {}));

      const indicators = await api().get(indicatorsPath());
      const project = await api().get(`/projects/${projectId}`);

      expect(indicators.status).toBe(HttpStatus.SERVICE_UNAVAILABLE);
      expect(project.status).toBe(HttpStatus.OK);
    });
  });

  describe('when evm-service answers outside the contract (D-021)', () => {
    it('responds 500 when evm-service rejects the request with 400', async () => {
      await addReferenceActivities();
      stub.respondWith((_request, response) =>
        sendJson(response, 400, { message: ['activities.0.name should not be empty'] }),
      );

      const response = await api().get(indicatorsPath());

      expect(response.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(response.body).toEqual(INTERNAL_ERROR_BODY);
    });

    it('responds 500 and logs when an activity is missing from the result', async () => {
      const loggedErrors = jest.spyOn(Logger.prototype, 'error').mockImplementation();
      const [, , testing] = await addReferenceActivities();
      stub.respondWith((evmRequest, response) => {
        const result = referenceCaseResult(evmRequest);
        sendJson(response, 200, { ...result, activities: result.activities.slice(0, 2) });
      });

      const response = await api().get(indicatorsPath());

      expect(response.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
      expect(response.body).toEqual(INTERNAL_ERROR_BODY);
      expect(loggedErrors).toHaveBeenCalledWith(
        `evm-service returned no indicators for activity ${testing?.id}`,
      );
    });
  });

  it('is documented in OpenAPI with its success and error responses', async () => {
    const response = await api().get('/api-docs-json');
    const { paths } = response.body as OpenAPIObject;
    const responses = Object.keys(
      paths['/projects/{projectId}/indicators']?.get?.responses ?? {},
    ).sort((a, b) => a.localeCompare(b));

    expect(responses).toEqual(['200', '400', '404', '500', '503']);
  });
});
