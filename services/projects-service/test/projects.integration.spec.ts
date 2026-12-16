import { HttpStatus } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import type {
  ProjectResponseDto,
  ProjectSummaryDto,
} from '../src/projects/dto/project-response.dto';
import { createTestApp, type TestApp } from './support/create-test-app';

interface ErrorBody {
  statusCode: number;
  message: string | string[];
  error: string;
}

const NEW_PROJECT = {
  name: 'Portal de clientes',
  description: 'Rediseño del portal de autogestión',
  statusDate: '2026-12-15',
};
const UNKNOWN_PROJECT_ID = '6760f0c2a1b2c3d4e5f60718';
const MALFORMED_PROJECT_ID = 'not-an-id';
const ISO_DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const OBJECT_ID = /^[0-9a-f]{24}$/;

describe('Projects API', () => {
  let testApp: TestApp;

  const api = () => request(testApp.app.getHttpServer());

  async function createProject(body: object = NEW_PROJECT): Promise<ProjectResponseDto> {
    const response = await api().post('/projects').send(body);
    return response.body as ProjectResponseDto;
  }

  beforeAll(async () => {
    testApp = await createTestApp('projects');
  });

  beforeEach(async () => {
    await testApp.clearDatabase();
  });

  afterAll(async () => {
    await testApp.close();
  });

  describe('POST /projects', () => {
    it('responds 201 with the created project and no activities', async () => {
      const response = await api().post('/projects').send(NEW_PROJECT);
      const body = response.body as ProjectResponseDto;

      expect(response.status).toBe(HttpStatus.CREATED);
      expect(body).toEqual({
        id: expect.stringMatching(OBJECT_ID) as unknown,
        name: 'Portal de clientes',
        description: 'Rediseño del portal de autogestión',
        statusDate: '2026-12-15',
        activities: [],
        createdAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
        updatedAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
      });
    });

    it('stores a missing description as null', async () => {
      const response = await api()
        .post('/projects')
        .send({ name: 'Sin descripción', statusDate: '2026-12-15' });

      expect(response.status).toBe(HttpStatus.CREATED);
      expect((response.body as ProjectResponseDto).description).toBeNull();
    });

    it.each([
      [{ statusDate: '2026-12-15' }, 'name should not be empty'],
      [{ ...NEW_PROJECT, name: '' }, 'name should not be empty'],
      [
        { ...NEW_PROJECT, name: 'x'.repeat(121) },
        'name must be shorter than or equal to 120 characters',
      ],
      [
        { ...NEW_PROJECT, description: 'x'.repeat(501) },
        'description must be shorter than or equal to 500 characters',
      ],
      [{ name: 'Sin fecha' }, 'statusDate must be a date in YYYY-MM-DD format'],
      [
        { ...NEW_PROJECT, statusDate: '15/12/2026' },
        'statusDate must be a date in YYYY-MM-DD format',
      ],
      [
        { ...NEW_PROJECT, statusDate: '2026-12-15T10:00:00Z' },
        'statusDate must be a date in YYYY-MM-DD format',
      ],
      [
        { ...NEW_PROJECT, statusDate: '2026-02-30' },
        'statusDate must be an existing calendar date',
      ],
      [{ ...NEW_PROJECT, activities: [] }, 'property activities should not exist'],
    ])('responds 400 for %j', async (body, expectedMessage) => {
      const response = await api().post('/projects').send(body);
      const error = response.body as ErrorBody;

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(error.error).toBe('Bad Request');
      expect(error.message).toContain(expectedMessage);
    });
  });

  describe('GET /projects', () => {
    it('responds 200 with an empty list when there are no projects', async () => {
      const response = await api().get('/projects');

      expect(response.status).toBe(HttpStatus.OK);
      expect(response.body).toEqual([]);
    });

    it('lists summaries newest first, with the activity count instead of the activities', async () => {
      const older = await createProject({ name: 'Primero', statusDate: '2026-12-01' });
      const newer = await createProject({ name: 'Segundo', statusDate: '2026-12-10' });

      const response = await api().get('/projects');
      const body = response.body as ProjectSummaryDto[];

      expect(response.status).toBe(HttpStatus.OK);
      expect(body.map((project) => project.id)).toEqual([newer.id, older.id]);
      expect(body[0]).toEqual({
        id: newer.id,
        name: 'Segundo',
        description: null,
        statusDate: '2026-12-10',
        activityCount: 0,
        createdAt: newer.createdAt,
        updatedAt: newer.updatedAt,
      });
    });
  });

  describe('GET /projects/:projectId', () => {
    it('responds 200 with the stored project', async () => {
      const created = await createProject();

      const response = await api().get(`/projects/${created.id}`);

      expect(response.status).toBe(HttpStatus.OK);
      expect(response.body).toEqual(created);
    });

    it('responds 404 when the project does not exist', async () => {
      const response = await api().get(`/projects/${UNKNOWN_PROJECT_ID}`);

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect(response.body).toEqual({
        statusCode: HttpStatus.NOT_FOUND,
        message: `Project ${UNKNOWN_PROJECT_ID} not found`,
        error: 'Not Found',
      });
    });

    it('responds 400 naming the parameter when the id is malformed', async () => {
      const response = await api().get(`/projects/${MALFORMED_PROJECT_ID}`);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(response.body).toEqual({
        statusCode: HttpStatus.BAD_REQUEST,
        message: 'projectId must be a 24-character hexadecimal id',
        error: 'Bad Request',
      });
    });
  });

  describe('PATCH /projects/:projectId', () => {
    it('changes only the fields sent', async () => {
      const created = await createProject();

      const response = await api()
        .patch(`/projects/${created.id}`)
        .send({ statusDate: '2026-12-31' });
      const body = response.body as ProjectResponseDto;

      expect(response.status).toBe(HttpStatus.OK);
      expect(body).toEqual({
        ...created,
        statusDate: '2026-12-31',
        updatedAt: expect.stringMatching(ISO_DATE_TIME) as unknown,
      });
    });

    it('clears the description when it is sent as null', async () => {
      const created = await createProject();

      const response = await api().patch(`/projects/${created.id}`).send({ description: null });

      expect(response.status).toBe(HttpStatus.OK);
      expect((response.body as ProjectResponseDto).description).toBeNull();
    });

    it('persists the change', async () => {
      const created = await createProject();
      await api().patch(`/projects/${created.id}`).send({ name: 'Portal renovado' });

      const response = await api().get(`/projects/${created.id}`);

      expect((response.body as ProjectResponseDto).name).toBe('Portal renovado');
    });

    it.each([
      [{ name: null }, 'name should not be empty'],
      [{ statusDate: null }, 'statusDate must be a date in YYYY-MM-DD format'],
      [{ name: '' }, 'name should not be empty'],
      [{ statusDate: '2026-13-01' }, 'statusDate must be an existing calendar date'],
      [{ activities: [] }, 'property activities should not exist'],
    ])('responds 400 for %j', async (body, expectedMessage) => {
      const created = await createProject();

      const response = await api().patch(`/projects/${created.id}`).send(body);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorBody).message).toContain(expectedMessage);
    });

    it('responds 404 when the project does not exist', async () => {
      const response = await api().patch(`/projects/${UNKNOWN_PROJECT_ID}`).send({ name: 'Nuevo' });

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect((response.body as ErrorBody).message).toBe(`Project ${UNKNOWN_PROJECT_ID} not found`);
    });

    it('responds 400 naming the parameter when the id is malformed', async () => {
      const response = await api()
        .patch(`/projects/${MALFORMED_PROJECT_ID}`)
        .send({ name: 'Nuevo' });

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorBody).message).toBe(
        'projectId must be a 24-character hexadecimal id',
      );
    });
  });

  describe('DELETE /projects/:projectId', () => {
    it('responds 204 with no body, after which the project is gone', async () => {
      const created = await createProject();

      const deleted = await api().delete(`/projects/${created.id}`);
      const fetched = await api().get(`/projects/${created.id}`);

      expect(deleted.status).toBe(HttpStatus.NO_CONTENT);
      expect(deleted.text).toBe('');
      expect(fetched.status).toBe(HttpStatus.NOT_FOUND);
    });

    it('responds 404 when the project does not exist', async () => {
      const response = await api().delete(`/projects/${UNKNOWN_PROJECT_ID}`);

      expect(response.status).toBe(HttpStatus.NOT_FOUND);
      expect((response.body as ErrorBody).message).toBe(`Project ${UNKNOWN_PROJECT_ID} not found`);
    });

    it('responds 400 naming the parameter when the id is malformed', async () => {
      const response = await api().delete(`/projects/${MALFORMED_PROJECT_ID}`);

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect((response.body as ErrorBody).message).toBe(
        'projectId must be a 24-character hexadecimal id',
      );
    });
  });

  describe('GET /api-docs-json', () => {
    it('documents every project endpoint with its success and error responses', async () => {
      const response = await api().get('/api-docs-json');
      const { paths } = response.body as OpenAPIObject;
      const documentedResponses = (path: string, method: 'get' | 'post' | 'patch' | 'delete') =>
        Object.keys(paths[path]?.[method]?.responses ?? {}).sort((a, b) => a.localeCompare(b));

      expect(response.status).toBe(HttpStatus.OK);
      expect(documentedResponses('/projects', 'post')).toEqual(['201', '400']);
      expect(documentedResponses('/projects', 'get')).toEqual(['200']);
      expect(documentedResponses('/projects/{projectId}', 'get')).toEqual(['200', '400', '404']);
      expect(documentedResponses('/projects/{projectId}', 'patch')).toEqual(['200', '400', '404']);
      expect(documentedResponses('/projects/{projectId}', 'delete')).toEqual(['204', '400', '404']);
    });
  });

  describe('CORS', () => {
    it('allows the Expo web origin', async () => {
      const response = await api()
        .options('/projects')
        .set('Origin', 'http://localhost:8081')
        .set('Access-Control-Request-Method', 'POST');

      expect(response.status).toBe(HttpStatus.NO_CONTENT);
      expect(response.headers['access-control-allow-origin']).toBe('http://localhost:8081');
    });

    it('does not allow other origins', async () => {
      const response = await api().get('/projects').set('Origin', 'http://evil.example');

      expect(response.headers['access-control-allow-origin']).toBeUndefined();
    });
  });
});
