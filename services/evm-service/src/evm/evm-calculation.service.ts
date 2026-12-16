import type { EvmCalculationRequest, EvmCalculationResult } from '@evm-dashboard/contracts';
import { Injectable } from '@nestjs/common';
import { calculateEvm } from '../domain/evm-calculator';

@Injectable()
export class EvmCalculationService {
  calculate(request: EvmCalculationRequest): EvmCalculationResult {
    return calculateEvm(request.activities);
  }
}
