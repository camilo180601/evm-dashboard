import type { CreateActivityRequest } from '@evm-dashboard/contracts';
import { ApiProperty } from '@nestjs/swagger';
import {
  ACTUAL_COST_PROPERTY,
  ACTUAL_PERCENT_LABEL,
  ACTUAL_PERCENT_PROPERTY,
  BUDGET_AT_COMPLETION_PROPERTY,
  IsActivityName,
  IsActualCost,
  IsBudgetAtCompletion,
  IsPercent,
  NAME_PROPERTY,
  PLANNED_PERCENT_LABEL,
  PLANNED_PERCENT_PROPERTY,
} from './activity-fields';

/** The activity inputs of the contract; the id is assigned by the database. */
export class CreateActivityDto implements CreateActivityRequest {
  @ApiProperty(NAME_PROPERTY)
  @IsActivityName()
  name!: string;

  @ApiProperty(BUDGET_AT_COMPLETION_PROPERTY)
  @IsBudgetAtCompletion()
  budgetAtCompletion!: number;

  @ApiProperty(PLANNED_PERCENT_PROPERTY)
  @IsPercent(PLANNED_PERCENT_LABEL)
  plannedPercent!: number;

  @ApiProperty(ACTUAL_PERCENT_PROPERTY)
  @IsPercent(ACTUAL_PERCENT_LABEL)
  actualPercent!: number;

  @ApiProperty(ACTUAL_COST_PROPERTY)
  @IsActualCost()
  actualCost!: number;
}
