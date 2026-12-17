import type { ValidationErrorResponse } from '@evm-dashboard/contracts';
import {
  DESIGN as DESIGN_ACTIVITY,
  DEVELOPMENT as DEVELOPMENT_ACTIVITY,
  REFERENCE_PROJECT,
  toCreateActivityRequest,
} from '@evm-dashboard/reference-case';
import { HttpStatus } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import type {
  ActivityResponseDto,
  ProjectResponseDto,
  ProjectSummaryDto,
} from '../src/projects/dto/project-response.dto';
import { createTestApp, type TestApp } from './support/create-test-app';

type ErrorBody = ValidationErrorResponse;

/** Bodies of POST /projects/:projectId/activities for two activities of the reference case. */
const DESIGN = toCreateActivityRequest(DESIGN_ACTIVITY);
const DEVELOPMENT = toCreateActivityRequest(DEVELOPMENT_ACTIVITY);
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
      .send({ name: REFERENCE_PROJECT.name, statusDate: REFERENCE_PROJECT.statusDate });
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
      [{ ...DESIGN, name: '' }, 'name', 'El nombre no puede estar vacío'],
      [
        { ...DESIGN, name: 'x'.repeat(121) },
        'name',
        'El nombre no puede tener más de 120 caracteres',
      ],
      [
        { ...DESIGN, budgetAtCompletion: 0 },
        'budgetAtCompletion',
        'El presupuesto (BAC) debe ser mayor que 0',
      ],
      [
        { ...DESIGN, budgetAtCompletion: -1 },
        'budgetAtCompletion',
        'El presupuesto (BAC) debe ser mayor que 0',
      ],
      [
        { ...DESIGN, budgetAtCompletion: '10000' },
        'budgetAtCompletion',
        'El presupuesto (BAC) debe ser un número',
      ],
      [
        { ...DESIGN, plannedPercent: -1 },
        'plannedPercent',
        'El % planificado no puede ser menor que 0',
      ],
      [
        { ...DESIGN, plannedPercent: 100.01 },
        'plannedPercent',
        'El % planificado no puede ser mayor que 100',
      ],
      [{ ...DESIGN, actualPercent: 101 }, 'actualPercent', 'El % real no puede ser mayor que 100'],
      [
        { ...DESIGN, actualCost: -0.01 },
        'actualCost',
        'El costo real (AC) no puede ser menor que 0',
      ],
      [{ ...DESIGN, actualCost: null }, 'actualCost', 'El costo real (AC) debe ser un número'],
      [{ ...DESIGN, id: 'design' }, 'id', 'El campo id no está permitido'],
    ])(
      'responds 400 for %j with the Spanish message of %s',
      async (body, field, expectedMessage) => {
        const response = await api().post(activitiesPath()).send(body);
        const error = response.body as ErrorBody;

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect(error.error).toBe('Bad Request');
        expect(error.errors?.[field]).toContain(expectedMessage);
        expect(error.message).toContain(expectedMessage);
        expect((await storedProject()).activities).toEqual([]);
      },
    );

    it('responds 400 listing every missing field', async () => {
      const response = await api().post(activitiesPath()).send({});
      const error = response.body as ErrorBody;

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(error.message).toEqual(
        expect.arrayContaining([
          'El nombre no puede estar vacío',
          'El presupuesto (BAC) debe ser mayor que 0',
          'El % planificado no puede ser menor que 0',
          'El % real no puede ser menor que 0',
          'El costo real (AC) no puede ser menor que 0',
        ]),
      );
      expect(Object.keys(error.errors ?? {})).toEqual([
        'name',
        'budgetAtCompletion',
        'plannedPercent',
        'actualPercent',
        'actualCost',
      ]);
    });

    it('responds 404 when the project does not exist', async () => {
      const response = await api().post(activitiesPath(UNKNOWN_ID)).send(DESIGN);

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect(response.body).toEqual({
        statusCode: HttpStatus.NOT_FOUND,
        message: `No existe un proyecto con el id ${UNKNOWN_ID}`,
        error: 'Not Found',
      });
    });

    it('responds 400 naming the parameter when the project id is malformed', async () => {
      const response = await api().post(activitiesPath(MALFORMED_ID)).send(DESIGN);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorBody).message).toBe(
        'El parámetro projectId debe ser un id hexadecimal de 24 caracteres',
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

    it('responds 200 with the activity unchanged when the body is empty', async () => {
      const design = await addActivity(DESIGN);

      const response = await api().patch(`${activitiesPath()}/${design.id}`).send({});

      expect(response.status).toBe(HttpStatus.OK);
      expect(response.body).toEqual(design);
      expect((await storedProject()).activities).toEqual([design]);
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
      [{ name: null }, 'name', 'El nombre no puede estar vacío'],
      [
        { budgetAtCompletion: null },
        'budgetAtCompletion',
        'El presupuesto (BAC) debe ser un número',
      ],
      [{ plannedPercent: null }, 'plannedPercent', 'El % planificado debe ser un número'],
      [{ actualPercent: 150 }, 'actualPercent', 'El % real no puede ser mayor que 100'],
      [{ actualCost: -5 }, 'actualCost', 'El costo real (AC) no puede ser menor que 0'],
      [{ id: UNKNOWN_ID }, 'id', 'El campo id no está permitido'],
    ])(
      'responds 400 for %j with the Spanish message of %s, without changing the activity',
      async (body, field, expectedMessage) => {
        const design = await addActivity(DESIGN);

        const response = await api().patch(`${activitiesPath()}/${design.id}`).send(body);

        expect(response.status).toBe(HttpStatus.BAD_REQUEST);
        expect((response.body as ErrorBody).errors?.[field]).toContain(expectedMessage);
        expect((await storedProject()).activities).toEqual([design]);
      },
    );

    it('responds 404 when the activity does not exist in the project', async () => {
      const response = await api()
        .patch(`${activitiesPath()}/${UNKNOWN_ID}`)
        .send({ actualCost: 1 });

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect((response.body as ErrorBody).message).toBe(
        `El proyecto ${projectId} no tiene una actividad con el id ${UNKNOWN_ID}`,
      );
    });

    it('responds 404 when the project does not exist', async () => {
      const design = await addActivity(DESIGN);

      const response = await api()
        .patch(`${activitiesPath(UNKNOWN_ID)}/${design.id}`)
        .send({ actualCost: 1 });

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect((response.body as ErrorBody).message).toBe(
        `No existe un proyecto con el id ${UNKNOWN_ID}`,
      );
    });

    it('responds 400 naming the parameter when the activity id is malformed', async () => {
      const response = await api()
        .patch(`${activitiesPath()}/${MALFORMED_ID}`)
        .send({ actualCost: 1 });

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorBody).message).toBe(
        'El parámetro activityId debe ser un id hexadecimal de 24 caracteres',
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
        `El proyecto ${projectId} no tiene una actividad con el id ${design.id}`,
      );
    });

    it('responds 404 when the project does not exist', async () => {
      const response = await api().delete(`${activitiesPath(UNKNOWN_ID)}/${UNKNOWN_ID}`);

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect((response.body as ErrorBody).message).toBe(
        `No existe un proyecto con el id ${UNKNOWN_ID}`,
      );
    });

    it('responds 400 naming the parameter when the activity id is malformed', async () => {
      const response = await api().delete(`${activitiesPath()}/${MALFORMED_ID}`);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorBody).message).toBe(
        'El parámetro activityId debe ser un id hexadecimal de 24 caracteres',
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
        '500',
      ]);
      expect(documentedResponses(activityPath, 'patch')).toEqual(['200', '400', '404', '500']);
      expect(documentedResponses(activityPath, 'delete')).toEqual(['204', '400', '404', '500']);
      expect(paths[activityPath]?.delete?.parameters).toEqual([
        expect.objectContaining({ name: 'projectId', in: 'path', required: true }),
        expect.objectContaining({ name: 'activityId', in: 'path', required: true }),
      ]);
    });
  });
});
