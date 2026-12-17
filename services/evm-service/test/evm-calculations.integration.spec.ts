import type { EvmCalculationResult } from '@evm-dashboard/contracts';
import {
  DESIGN,
  DESIGN_INDICATORS,
  EMPTY_PROJECT_INDICATORS,
  REFERENCE_ACTIVITIES,
  REFERENCE_PROJECT_INDICATORS,
} from '@evm-dashboard/reference-case';
import { HttpStatus, type INestApplication, Logger } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import type { App } from 'supertest/types';
import { EvmCalculationService } from '../src/evm/evm-calculation.service';
import { buildActivity } from './fixtures/evm-activities';
import { createTestApp } from './support/create-test-app';

const CALCULATIONS_PATH = '/evm/calculations';

interface ErrorBody {
  statusCode: number;
  message: string[];
  error: string;
}

const INVALID_REQUESTS = [
  {
    rule: 'BAC must be greater than 0',
    body: { activities: [buildActivity({ budgetAtCompletion: 0 })] },
    message: 'activities.0.budgetAtCompletion must be a positive number',
  },
  {
    rule: 'the planned percentage cannot exceed 100',
    body: { activities: [buildActivity({ plannedPercent: 101 })] },
    message: 'activities.0.plannedPercent must not be greater than 100',
  },
  {
    rule: 'the actual percentage cannot be negative',
    body: { activities: [buildActivity({ actualPercent: -1 })] },
    message: 'activities.0.actualPercent must not be less than 0',
  },
  {
    rule: 'AC cannot be negative',
    body: { activities: [buildActivity({ actualCost: -1 })] },
    message: 'activities.0.actualCost must not be less than 0',
  },
  {
    rule: 'the activity name cannot be empty',
    body: { activities: [buildActivity({ name: '' })] },
    message: 'activities.0.name should not be empty',
  },
  {
    rule: 'unknown properties are rejected',
    body: { activities: [{ ...buildActivity(), extra: 1 }] },
    message: 'activities.0.property extra should not exist',
  },
  {
    rule: 'numbers sent as text are rejected',
    body: { activities: [{ ...buildActivity(), budgetAtCompletion: '10000' }] },
    message:
      'activities.0.budgetAtCompletion must be a number conforming to the specified constraints',
  },
  {
    rule: 'activities must be a list',
    body: {},
    message: 'activities must be an array',
  },
];

describe(`POST ${CALCULATIONS_PATH}`, () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('with the reference case (docs/evm/reference-case.md)', () => {
    const calculateReferenceCase = () =>
      request(app.getHttpServer())
        .post(CALCULATIONS_PATH)
        .send({ activities: REFERENCE_ACTIVITIES });

    it('responds 200 because no resource is created', async () => {
      const response = await calculateReferenceCase();

      expect(response.status).toBe(HttpStatus.OK);
    });

    it('returns one indicator set per activity, in input order', async () => {
      const response = await calculateReferenceCase();

      expect(
        (response.body as EvmCalculationResult).activities.map((activity) => activity.id),
      ).toEqual(REFERENCE_ACTIVITIES.map(({ id }) => id));
    });

    it('returns every indicator of the Design activity with its interpretation', async () => {
      const response = await calculateReferenceCase();

      expect((response.body as EvmCalculationResult).activities[0]).toEqual({
        id: DESIGN.id,
        ...DESIGN_INDICATORS,
      });
    });

    it('returns the consolidated project indicators with their interpretation', async () => {
      const response = await calculateReferenceCase();

      expect((response.body as EvmCalculationResult).project).toEqual(REFERENCE_PROJECT_INDICATORS);
    });
  });

  describe('with an empty activity list', () => {
    it('responds 200 with no activities and a NO_ACTIVITIES project, with its labels', async () => {
      const response = await request(app.getHttpServer())
        .post(CALCULATIONS_PATH)
        .send({ activities: [] });

      expect(response.status).toBe(HttpStatus.OK);
      expect(response.body).toEqual({ activities: [], project: EMPTY_PROJECT_INDICATORS });
    });
  });

  describe.each(INVALID_REQUESTS)('when $rule', ({ body, message }) => {
    it('responds 400 with the standard error body naming the failing field', async () => {
      const response = await request(app.getHttpServer()).post(CALCULATIONS_PATH).send(body);

      const error = response.body as ErrorBody;

      expect(response.status).toBe(HttpStatus.BAD_REQUEST);
      expect(error.error).toBe('Bad Request');
      expect(error.statusCode).toBe(HttpStatus.BAD_REQUEST);
      expect(error.message).toContain(message);
    });
  });
});

describe('POST /evm/calculations when the calculation fails unexpectedly', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('responds 500 with the standard body and logs the error', async () => {
    const failure = new Error('Unexpected calculation failure');
    const loggedErrors = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    jest.spyOn(app.get(EvmCalculationService), 'calculate').mockImplementation(() => {
      throw failure;
    });

    const response = await request(app.getHttpServer())
      .post(CALCULATIONS_PATH)
      .send({ activities: [DESIGN] });

    expect(response.status).toBe(HttpStatus.INTERNAL_SERVER_ERROR);
    expect(response.body).toEqual({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Unexpected error while calculating the EVM indicators',
      error: 'Internal Server Error',
    });
    expect(loggedErrors).toHaveBeenCalledWith(failure);
  });
});

describe('GET /api-docs-json', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('documents POST /evm/calculations with its 200, 400 and 500 responses', async () => {
    const response = await request(app.getHttpServer()).get('/api-docs-json');

    const document = response.body as OpenAPIObject;

    expect(response.status).toBe(HttpStatus.OK);
    expect(Object.keys(document.paths[CALCULATIONS_PATH]?.post?.responses ?? {})).toEqual([
      '200',
      '400',
      '500',
    ]);
  });
});
