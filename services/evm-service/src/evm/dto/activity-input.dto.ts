import type { ActivityInput } from '@evm-dashboard/contracts';
import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, IsString, Max, Min } from 'class-validator';

const BUDGET_AT_COMPLETION_EXCLUSIVE_MINIMUM = 0;
const MIN_PERCENT = 0;
const MAX_PERCENT = 100;
const MIN_ACTUAL_COST = 0;
const FINITE_NUMBER = { allowNaN: false, allowInfinity: false };

/** Activity inputs validated with the rules of D-005. */
export class ActivityInputDto implements ActivityInput {
  @ApiProperty({
    description: 'Activity identifier, returned with its indicators',
    example: 'design',
  })
  @IsString()
  @IsNotEmpty()
  id!: string;

  @ApiProperty({ description: 'Activity name', example: 'Diseño' })
  @IsString()
  @IsNotEmpty()
  name!: string;

  @ApiProperty({
    description: 'Budget at completion (BAC). Must be greater than 0.',
    exclusiveMinimum: true,
    minimum: BUDGET_AT_COMPLETION_EXCLUSIVE_MINIMUM,
    example: 10000,
  })
  @IsNumber(FINITE_NUMBER)
  @IsPositive()
  budgetAtCompletion!: number;

  @ApiProperty({
    description: 'Planned progress at the status date, from 0 to 100',
    minimum: MIN_PERCENT,
    maximum: MAX_PERCENT,
    example: 50,
  })
  @IsNumber(FINITE_NUMBER)
  @Min(MIN_PERCENT)
  @Max(MAX_PERCENT)
  plannedPercent!: number;

  @ApiProperty({
    description: 'Actual progress completed, from 0 to 100',
    minimum: MIN_PERCENT,
    maximum: MAX_PERCENT,
    example: 60,
  })
  @IsNumber(FINITE_NUMBER)
  @Min(MIN_PERCENT)
  @Max(MAX_PERCENT)
  actualPercent!: number;

  @ApiProperty({
    description: 'Actual cost (AC) incurred to date. 0 or more.',
    minimum: MIN_ACTUAL_COST,
    example: 4800,
  })
  @IsNumber(FINITE_NUMBER)
  @Min(MIN_ACTUAL_COST)
  actualCost!: number;
}
