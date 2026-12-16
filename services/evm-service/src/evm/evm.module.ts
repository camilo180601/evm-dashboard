import { Module } from '@nestjs/common';
import { EvmCalculationController } from './evm-calculation.controller';
import { EvmCalculationService } from './evm-calculation.service';

@Module({
  controllers: [EvmCalculationController],
  providers: [EvmCalculationService],
})
export class EvmModule {}
