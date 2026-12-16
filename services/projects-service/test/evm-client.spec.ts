import { InternalServerErrorException, Logger, ServiceUnavailableException } from '@nestjs/common';
import { EvmClient } from '../src/evm-client/evm-client';
import { EMPTY_PROJECT_INDICATORS, REFERENCE_PROJECT_INDICATORS } from './fixtures/reference-case';
import { EvmServiceStub, referenceCaseResult, sendJson } from './support/evm-service-stub';

const TIMEOUT_MS = 200;
const DESIGN_INPUT = {
  id: 'design',
  name: 'Diseño',
  budgetAtCompletion: 10000,
  plannedPercent: 50,
  actualPercent: 60,
  actualCost: 4800,
};
const UNAVAILABLE_MESSAGE =
  'EVM indicators are temporarily unavailable because evm-service did not respond. Try again in a few moments.';

describe('EvmClient against a local HTTP server', () => {
  const stub = new EvmServiceStub();
  let client: EvmClient;
  let loggedErrors: jest.SpyInstance;

  beforeAll(async () => {
    await stub.start();
    client = new EvmClient({ baseUrl: stub.url, timeoutMs: TIMEOUT_MS });
  });

  beforeEach(() => {
    stub.reset();
    loggedErrors = jest.spyOn(Logger.prototype, 'error').mockImplementation();
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  afterAll(async () => {
    await stub.stop();
  });

  it('posts the activities as JSON to /evm/calculations and returns the result', async () => {
    const result = await client.calculate({ activities: [DESIGN_INPUT] });

    expect(stub.requests).toEqual([
      { method: 'POST', url: '/evm/calculations', body: { activities: [DESIGN_INPUT] } },
    ]);
    expect(result).toEqual(referenceCaseResult({ activities: [DESIGN_INPUT] }));
    expect(result.project).toEqual(REFERENCE_PROJECT_INDICATORS);
  });

  it('sends an empty list for a project without activities', async () => {
    const result = await client.calculate({ activities: [] });

    expect(stub.requests[0]?.body).toEqual({ activities: [] });
    expect(result).toEqual({ activities: [], project: EMPTY_PROJECT_INDICATORS });
  });

  it.each([500, 502, 503])('throws 503 when evm-service answers %i', async (status) => {
    stub.respondWith((_request, response) => sendJson(response, status, { message: 'down' }));

    await expect(client.calculate({ activities: [DESIGN_INPUT] })).rejects.toThrow(
      new ServiceUnavailableException(UNAVAILABLE_MESSAGE),
    );
  });

  it('throws 503 when evm-service closes the connection without answering', async () => {
    stub.respondWith((_request, response) => {
      response.socket?.destroy();
    });

    await expect(client.calculate({ activities: [DESIGN_INPUT] })).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('throws 503 when evm-service does not answer within the timeout', async () => {
    stub.respondWith(() => undefined);

    await expect(client.calculate({ activities: [DESIGN_INPUT] })).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('throws 503 when the response body stalls past the timeout', async () => {
    stub.respondWith((_request, response) => {
      response.writeHead(200, { 'Content-Type': 'application/json' });
      response.write('{"activities":');
    });

    await expect(client.calculate({ activities: [DESIGN_INPUT] })).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('throws 503 when nothing listens at the evm-service URL', async () => {
    const stopped = new EvmServiceStub();
    await stopped.start();
    const unreachableUrl = stopped.url;
    await stopped.stop();

    const unreachable = new EvmClient({ baseUrl: unreachableUrl, timeoutMs: TIMEOUT_MS });

    await expect(unreachable.calculate({ activities: [] })).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it.each([400, 404])(
    'throws 500 and logs the answer when evm-service answers %i (D-021)',
    async (status) => {
      stub.respondWith((_request, response) =>
        sendJson(response, status, { message: ['activities.0.name should not be empty'] }),
      );

      await expect(client.calculate({ activities: [DESIGN_INPUT] })).rejects.toThrow(
        new InternalServerErrorException('EVM indicators could not be calculated'),
      );
      expect(loggedErrors).toHaveBeenCalledWith(
        `evm-service answered ${status} instead of 200: {"message":["activities.0.name should not be empty"]}`,
      );
    },
  );
});
