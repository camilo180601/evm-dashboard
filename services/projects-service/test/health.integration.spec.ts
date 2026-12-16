import { HttpStatus } from '@nestjs/common';
import request from 'supertest';
import { HEALTH_STATUS_UP } from '../src/health/health.controller';
import { createTestApp, type TestApp } from './support/create-test-app';

describe('GET /health', () => {
  let testApp: TestApp;

  beforeAll(async () => {
    testApp = await createTestApp('health');
  });

  afterAll(async () => {
    await testApp.close();
  });

  it('responds 200 with status up', async () => {
    const response = await request(testApp.app.getHttpServer()).get('/health');

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toEqual({ status: HEALTH_STATUS_UP });
  });
});
