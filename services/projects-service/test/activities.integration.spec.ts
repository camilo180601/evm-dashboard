import { HttpStatus } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import type {
  ActivityResponseDto,
  ProjectResponseDto,
  ProjectSummaryDto,
} from '../src/projects/dto/project-response.dto';
import { createTestApp, type TestApp } from './support/create-test-app';

interface ErrorBody {
  statusCode: number;
  message: string | string[];
  error: string;
}

/** Inputs of the "Diseño" activity of the reference case (docs/evm/reference-case.md). */
const DESIGN = {
  name: 'Diseño',
  budgetAtCompletion: 10000,
  plannedPercent: 50,
  actualPercent: 60,
  actualCost: 4800,
};
const DEVELOPMENT = {
  name: 'Desarrollo',
  budgetAtCompletion: 20000,
  plannedPercent: 50,
  actualPercent: 40,
  actualCost: 8000,
};
const UNKNOWN_ID = '6760f0c2a1b2c3d4e5f60718';
const MALFORMED_ID = 'not-an-id';
const OBJECT_ID = /^[0-9a-f]{24}$/;

describe('Activities API', () => {
  let testApp: TestApp;
  let projectId: string;

  const api = () => request(testApp.app.getHttpServer());
  const activitiesPath = (id = projectId) => `/projects/${id}/activities`;

  async function addActivity(body: object = DESIGN): Promise<ActivityResponseDto> {
    const response = await api().post(activitiesPath()).send(body);
    return response.body as ActivityResponseDto;
  }

  async function storedProject(): Promise<ProjectResponseDto> {
    const response = await api().get(`/projects/${projectId}`);
    return response.body as ProjectResponseDto;
  }

  beforeAll(async () => {
    testApp = await createTestApp('activities');
  });

  beforeEach(async () => {
    await testApp.clearDatabase();
    const response = await api()
      .post('/projects')
      .send({ name: 'Portal de clientes', statusDate: '2026-12-15' });
    projectId = (response.body as ProjectResponseDto).id;
  });

  afterAll(async () => {
    await testApp.close();
  });

  describe('POST /projects/:projectId/activities', () => {
    it('responds 201 with the created activity and stores it in the project', async () => {
      const response = await api().post(activitiesPath()).send(DESIGN);
      const activity = response.body as ActivityResponseDto;

      expect(response.status).toBe(HttpStatus.CREATED);
      expect(activity).toEqual({ id: expect.stringMatching(OBJECT_ID) as unknown, ...DESIGN });
      expect((await storedProject()).activities).toEqual([activity]);
    });

    it('keeps the activities in insertion order and counts them in the project list', async () => {
      const design = await addActivity(DESIGN);
      const development = await addActivity(DEVELOPMENT);

      const projects = (await api().get('/projects')).body as ProjectSummaryDto[];

      expect((await storedProject()).activities).toEqual([design, development]);
      expect(projects[0]?.activityCount).toBe(2);
    });

    it('accepts the limits of D-005: 0 % and 100 % progress and AC of 0', async () => {
      const limits = { ...DESIGN, plannedPercent: 0, actualPercent: 100, actualCost: 0 };

      const response = await api().post(activitiesPath()).send(limits);

      expect(response.status).toBe(HttpStatus.CREATED);
      expect(response.body).toEqual({ id: expect.stringMatching(OBJECT_ID) as unknown, ...limits });
    });

    it('accepts decimal amounts and percentages', async () => {
      const decimals = {
        ...DESIGN,
        budgetAtCompletion: 1234.56,
        plannedPercent: 33.3,
        actualCost: 0.01,
      };

      const response = await api().post(activitiesPath()).send(decimals);

      expect(response.status).toBe(HttpStatus.CREATED);
      expect(response.body).toEqual({
        id: expect.stringMatching(OBJECT_ID) as unknown,
        ...decimals,
      });
    });

    it.each([
      [{ ...DESIGN, name: '' }, 'name should not be empty'],
      [
        { ...DESIGN, name: 'x'.repeat(121) },
        'name must be shorter than or equal to 120 characters',
      ],
      [{ ...DESIGN, budgetAtCompletion: 0 }, 'budgetAtCompletion must be a positive number'],
      [{ ...DESIGN, budgetAtCompletion: -1 }, 'budgetAtCompletion must be a positive number'],
      [
        { ...DESIGN, budgetAtCompletion: '10000' },
        'budgetAtCompletion must be a number conforming to the specified constraints',
      ],
      [{ ...DESIGN, plannedPercent: -1 }, 'plannedPercent must not be less than 0'],
      [{ ...DESIGN, plannedPercent: 100.01 }, 'plannedPercent must not be greater than 100'],
      [{ ...DESIGN, actualPercent: 101 }, 'actualPercent must not be greater than 100'],
      [{ ...DESIGN, actualCost: -0.01 }, 'actualCost must not be less than 0'],
      [{ ...DESIGN, actualCost: null }, 'actualCost must not be less than 0'],
      [{ ...DESIGN, id: 'design' }, 'property id should not exist'],
    ])('responds 400 for %j', async (body, expectedMessage) => {
      const response = await api().post(activitiesPath()).send(body);
      const error = response.body as ErrorBody;

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(error.error).toBe('Bad Request');
      expect(error.message).toContain(expectedMessage);
      expect((await storedProject()).activities).toEqual([]);
    });

    it('responds 400 listing every missing field', async () => {
      const response = await api().post(activitiesPath()).send({});
      const error = response.body as ErrorBody;

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(error.message).toEqual(
        expect.arrayContaining([
          'name should not be empty',
          'budgetAtCompletion must be a positive number',
          'plannedPercent must not be less than 0',
          'actualPercent must not be less than 0',
          'actualCost must not be less than 0',
        ]),
      );
    });

    it('responds 404 when the project does not exist', async () => {
      const response = await api().post(activitiesPath(UNKNOWN_ID)).send(DESIGN);

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect(response.body).toEqual({
        statusCode: HttpStatus.NOT_FOUND,
        message: `Project ${UNKNOWN_ID} not found`,
        error: 'Not Found',
      });
    });

    it('responds 400 naming the parameter when the project id is malformed', async () => {
      const response = await api().post(activitiesPath(MALFORMED_ID)).send(DESIGN);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorBody).message).toBe(
        'projectId must be a 24-character hexadecimal id',
      );
    });
  });

  describe('PATCH /projects/:projectId/activities/:activityId', () => {
    it('changes only the fields sent and responds 200 with the activity', async () => {
      const design = await addActivity(DESIGN);

      const response = await api()
        .patch(`${activitiesPath()}/${design.id}`)
        .send({ actualPercent: 80, actualCost: 7000 });

      expect(response.status).toBe(HttpStatus.OK);
      expect(response.body).toEqual({ ...design, actualPercent: 80, actualCost: 7000 });
    });

    it('changes only the activity addressed and persists the change', async () => {
      const design = await addActivity(DESIGN);
      const development = await addActivity(DEVELOPMENT);

      await api().patch(`${activitiesPath()}/${development.id}`).send({ name: 'Construcción' });

      expect((await storedProject()).activities).toEqual([
        design,
        { ...development, name: 'Construcción' },
      ]);
    });

    it.each([
      [{ name: null }, 'name should not be empty'],
      [{ budgetAtCompletion: null }, 'budgetAtCompletion must be a positive number'],
      [{ plannedPercent: null }, 'plannedPercent must not be less than 0'],
      [{ actualPercent: 150 }, 'actualPercent must not be greater than 100'],
      [{ actualCost: -5 }, 'actualCost must not be less than 0'],
      [{ id: UNKNOWN_ID }, 'property id should not exist'],
    ])('responds 400 for %j without changing the activity', async (body, expectedMessage) => {
      const design = await addActivity(DESIGN);

      const response = await api().patch(`${activitiesPath()}/${design.id}`).send(body);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorBody).message).toContain(expectedMessage);
      expect((await storedProject()).activities).toEqual([design]);
    });

    it('responds 404 when the activity does not exist in the project', async () => {
      const response = await api()
        .patch(`${activitiesPath()}/${UNKNOWN_ID}`)
        .send({ actualCost: 1 });

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect((response.body as ErrorBody).message).toBe(
        `Activity ${UNKNOWN_ID} not found in project ${projectId}`,
      );
    });

    it('responds 404 when the project does not exist', async () => {
      const design = await addActivity(DESIGN);

      const response = await api()
        .patch(`${activitiesPath(UNKNOWN_ID)}/${design.id}`)
        .send({ actualCost: 1 });

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect((response.body as ErrorBody).message).toBe(`Project ${UNKNOWN_ID} not found`);
    });

    it('responds 400 naming the parameter when the activity id is malformed', async () => {
      const response = await api()
        .patch(`${activitiesPath()}/${MALFORMED_ID}`)
        .send({ actualCost: 1 });

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorBody).message).toBe(
        'activityId must be a 24-character hexadecimal id',
      );
    });
  });

  describe('DELETE /projects/:projectId/activities/:activityId', () => {
    it('responds 204 with no body and removes only that activity', async () => {
      const design = await addActivity(DESIGN);
      const development = await addActivity(DEVELOPMENT);

      const response = await api().delete(`${activitiesPath()}/${design.id}`);

      expect(response.status).toBe(HttpStatus.NO_CONTENT);
      expect(response.text).toBe('');
      expect((await storedProject()).activities).toEqual([development]);
    });

    it('responds 404 when the activity was already deleted', async () => {
      const design = await addActivity(DESIGN);
      await api().delete(`${activitiesPath()}/${design.id}`);

      const response = await api().delete(`${activitiesPath()}/${design.id}`);

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect((response.body as ErrorBody).message).toBe(
        `Activity ${design.id} not found in project ${projectId}`,
      );
    });

    it('responds 404 when the project does not exist', async () => {
      const response = await api().delete(`${activitiesPath(UNKNOWN_ID)}/${UNKNOWN_ID}`);

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect((response.body as ErrorBody).message).toBe(`Project ${UNKNOWN_ID} not found`);
    });

    it('responds 400 naming the parameter when the activity id is malformed', async () => {
      const response = await api().delete(`${activitiesPath()}/${MALFORMED_ID}`);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorBody).message).toBe(
        'activityId must be a 24-character hexadecimal id',
      );
    });
  });

  describe('GET /api-docs-json', () => {
    it('documents every activity endpoint with its success and error responses', async () => {
      const response = await api().get('/api-docs-json');
      const { paths } = response.body as OpenAPIObject;
      const documentedResponses = (path: string, method: 'post' | 'patch' | 'delete') =>
        Object.keys(paths[path]?.[method]?.responses ?? {}).sort((a, b) => a.localeCompare(b));
      const activityPath = '/projects/{projectId}/activities/{activityId}';

      expect(documentedResponses('/projects/{projectId}/activities', 'post')).toEqual([
        '201',
        '400',
        '404',
      ]);
      expect(documentedResponses(activityPath, 'patch')).toEqual(['200', '400', '404']);
      expect(documentedResponses(activityPath, 'delete')).toEqual(['204', '400', '404']);
    });
  });
});
