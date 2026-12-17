import type { EvmCalculationRequest, EvmCalculationResult } from '@evm-dashboard/contracts';
import {
  HttpStatus,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { errorMessages } from '../common/error-messages';
import { EVM_CLIENT_OPTIONS, type EvmClientOptions } from './evm-client-options';

const CALCULATIONS_PATH = '/evm/calculations';
const JSON_HEADERS = { 'Content-Type': 'application/json', Accept: 'application/json' };

interface EvmResponse {
  status: HttpStatus;
  body: string;
}

export function indicatorsUnavailable(): ServiceUnavailableException {
  return new ServiceUnavailableException(errorMessages.indicatorsUnavailable);
}

export function indicatorsInternalError(): InternalServerErrorException {
  return new InternalServerErrorException(errorMessages.indicatorsNotCalculated);
}

/**
 * HTTP client of evm-service (D-022): native fetch with a timeout and no retries, because the
 * calculation is instantaneous and a real failure is not fixed by retrying.
 */
@Injectable()
export class EvmClient {
  private readonly logger = new Logger(EvmClient.name);

  constructor(@Inject(EVM_CLIENT_OPTIONS) private readonly options: EvmClientOptions) {}

  async calculate(request: EvmCalculationRequest): Promise<EvmCalculationResult> {
    const { status, body } = await this.send(request);
    if (status === HttpStatus.OK) {
      return this.parseResult(body);
    }
    if (status >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.warn(`evm-service responded ${status}: ${body}`);
      throw indicatorsUnavailable();
    }
    // projects-service validates every input first, so a 400 or any other answer outside the
    // contract is a bug between the two services, not something the user can fix (D-021).
    this.logger.error(`evm-service answered ${status} instead of ${HttpStatus.OK}: ${body}`);
    throw indicatorsInternalError();
  }

  /** A 200 whose body is not JSON is outside the contract too (D-021). */
  private parseResult(body: string): EvmCalculationResult {
    try {
      return JSON.parse(body) as EvmCalculationResult;
    } catch {
      this.logger.error(
        `evm-service answered ${HttpStatus.OK} with a body that is not JSON: ${body}`,
      );
      throw indicatorsInternalError();
    }
  }

  /** The body is read inside the timeout too, so a response that stalls midway also means 503. */
  private async send(request: EvmCalculationRequest): Promise<EvmResponse> {
    try {
      const response = await fetch(`${this.options.baseUrl}${CALCULATIONS_PATH}`, {
        method: 'POST',
        headers: JSON_HEADERS,
        body: JSON.stringify(request),
        signal: AbortSignal.timeout(this.options.timeoutMs),
      });
      return { status: response.status as HttpStatus, body: await response.text() };
    } catch (error) {
      this.logger.warn(`evm-service did not respond: ${String(error)}`);
      throw indicatorsUnavailable();
    }
  }
}
