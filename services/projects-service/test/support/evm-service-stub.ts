import type { EvmCalculationRequest, EvmCalculationResult } from '@evm-dashboard/contracts';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import {
  EMPTY_PROJECT_INDICATORS,
  REFERENCE_CASE,
  REFERENCE_PROJECT_INDICATORS,
} from '@evm-dashboard/reference-case';

const LOOPBACK_HOST = '127.0.0.1';
const OK_STATUS = 200;

export type StubHandler = (
  request: EvmCalculationRequest,
  response: ServerResponse,
) => void | Promise<void>;

export function sendJson(response: ServerResponse, status: number, body: unknown): void {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

/** Answers like evm-service for the reference case and for an empty project. */
export function referenceCaseResult(request: EvmCalculationRequest): EvmCalculationResult {
  return {
    activities: request.activities.map(({ id, name }) => {
      const known = REFERENCE_CASE.find(({ activity }) => activity.name === name);
      if (known === undefined) {
        throw new Error(`The stub only knows the reference case activities, not ${name}`);
      }
      return { id, ...known.indicators };
    }),
    project:
      request.activities.length === 0 ? EMPTY_PROJECT_INDICATORS : REFERENCE_PROJECT_INDICATORS,
  };
}

export const answerReferenceCase: StubHandler = (request, response) =>
  sendJson(response, OK_STATUS, referenceCaseResult(request));

async function readBody(message: IncomingMessage): Promise<EvmCalculationRequest> {
  const chunks: Buffer[] = [];
  for await (const chunk of message) {
    chunks.push(chunk as Buffer);
  }
  return JSON.parse(Buffer.concat(chunks).toString()) as EvmCalculationRequest;
}

/** A local HTTP server that stands in for evm-service and records what it receives. */
export class EvmServiceStub {
  readonly requests: { method?: string; url?: string; body: EvmCalculationRequest }[] = [];
  private handler: StubHandler = answerReferenceCase;
  private readonly server: Server = createServer((message, response) => {
    void this.handle(message, response);
  });

  get url(): string {
    const { port } = this.server.address() as AddressInfo;
    return `http://${LOOPBACK_HOST}:${port}`;
  }

  async start(): Promise<void> {
    await new Promise<void>((resolve) => this.server.listen(0, LOOPBACK_HOST, resolve));
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise<void>((resolve, reject) =>
      this.server.close((error) => (error ? reject(error) : resolve())),
    );
  }

  respondWith(handler: StubHandler): void {
    this.handler = handler;
  }

  reset(): void {
    this.requests.length = 0;
    this.handler = answerReferenceCase;
  }

  private async handle(message: IncomingMessage, response: ServerResponse): Promise<void> {
    const body = await readBody(message);
    this.requests.push({ method: message.method, url: message.url, body });
    await this.handler(body, response);
  }
}
