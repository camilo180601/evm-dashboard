import { Module } from '@nestjs/common';
import { EvmClientModule } from '../evm-client/evm-client.module';
import { ProjectsModule } from '../projects/projects.module';
import { IndicatorsController } from './indicators.controller';
import { IndicatorsService } from './indicators.service';

@Module({
  imports: [ProjectsModule, EvmClientModule],
  controllers: [IndicatorsController],
  providers: [IndicatorsService],
})
export class IndicatorsModule {}
