import {
  CostPerformanceStatus,
  type EvmCalculationResult,
  SchedulePerformanceStatus,
  UndefinedIndicatorReason,
} from '@evm-dashboard/contracts';
import { HttpStatus, type INestApplication } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import request from 'supertest';
import type { App } from 'supertest/types';
import { buildActivity, REFERENCE_CASE_ACTIVITIES } from './fixtures/evm-activities';
import { createTestApp } from './support/create-test-app';

const CALCULATIONS_PATH = '/evm/calculations';

interface ErrorBody {
  statusCode: number;
  message: string[];
  error: string;
}

const EXPECTED_DESIGN_INDICATORS = {
  id: 'design',
  plannedValue: 5000,
  earnedValue: 6000,
  costVariance: 1200,
  scheduleVariance: 1000,
  costPerformanceIndex: {
    value: 1.25,
    status: CostPerformanceStatus.UNDER_BUDGET,
    label: 'Bajo presupuesto',
    reason: null,
  },
  schedulePerformanceIndex: {
    value: 1.2,
    status: SchedulePerformanceStatus.AHEAD,
    label: 'Adelantado',
    reason: null,
  },
  estimateAtCompletion: { value: 8000, reason: null },
  varianceAtCompletion: { value: 2000, reason: null },
};

const EXPECTED_REFERENCE_PROJECT = {
  budgetAtCompletion: 60000,
  plannedValue: 30000,
  earnedValue: 29000,
  actualCost: 32800,
  costVariance: -3800,
  scheduleVariance: -1000,
  costPerformanceIndex: {
    value: 0.88,
    status: CostPerformanceStatus.OVER_BUDGET,
    label: 'Sobre presupuesto',
    reason: null,
  },
  schedulePerformanceIndex: {
    value: 0.97,
    status: SchedulePerformanceStatus.BEHIND,
    label: 'Atrasado',
    reason: null,
  },
  estimateAtCompletion: { value: 67862.07, reason: null },
  varianceAtCompletion: { value: -7862.07, reason: null },
};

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
        .send({ activities: REFERENCE_CASE_ACTIVITIES });

    it('responds 200 because no resource is created', async () => {
      const response = await calculateReferenceCase();

      expect(response.status).toBe(HttpStatus.OK);
    });

    it('returns one indicator set per activity, in input order', async () => {
      const response = await calculateReferenceCase();

      expect(
        (response.body as EvmCalculationResult).activities.map((activity) => activity.id),
      ).toEqual(['design', 'development', 'testing']);
    });

    it('returns every indicator of the Design activity with its interpretation', async () => {
      const response = await calculateReferenceCase();

      expect((response.body as EvmCalculationResult).activities[0]).toEqual(
        EXPECTED_DESIGN_INDICATORS,
      );
    });

    it('returns the consolidated project indicators with their interpretation', async () => {
      const response = await calculateReferenceCase();

      expect((response.body as EvmCalculationResult).project).toEqual(EXPECTED_REFERENCE_PROJECT);
    });
  });

  describe('with an empty activity list', () => {
    it('responds 200 with no activities and NOT_APPLICABLE project indices', async () => {
      const response = await request(app.getHttpServer())
        .post(CALCULATIONS_PATH)
        .send({ activities: [] });

      const result = response.body as EvmCalculationResult;

      expect(response.status).toBe(HttpStatus.OK);
      expect(result.activities).toEqual([]);
      expect(result.project.costPerformanceIndex).toEqual({
        value: null,
        status: CostPerformanceStatus.NOT_APPLICABLE,
        label: 'No aplica',
        reason: UndefinedIndicatorReason.NO_ACTIVITIES,
      });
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

describe('GET /api-docs-json', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('documents POST /evm/calculations with its 200 and 400 responses', async () => {
    const response = await request(app.getHttpServer()).get('/api-docs-json');

    const document = response.body as OpenAPIObject;

    expect(response.status).toBe(HttpStatus.OK);
    expect(Object.keys(document.paths[CALCULATIONS_PATH]?.post?.responses ?? {})).toEqual([
      '200',
      '400',
    ]);
  });
});
