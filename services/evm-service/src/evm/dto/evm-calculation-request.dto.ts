import type { EvmCalculationRequest } from '@evm-dashboard/contracts';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, ValidateNested } from 'class-validator';
import { ActivityInputDto } from './activity-input.dto';

export class EvmCalculationRequestDto implements EvmCalculationRequest {
  @ApiProperty({
    type: [ActivityInputDto],
    description:
      'Activities of one project. An empty list is valid: the project indices are NOT_APPLICABLE.',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ActivityInputDto)
  activities!: ActivityInputDto[];
}
