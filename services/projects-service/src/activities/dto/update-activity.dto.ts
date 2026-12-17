import type { UpdateActivityRequest } from '@evm-dashboard/contracts';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { ValidateWhenPresent } from '../../common/validate-when-present.decorator';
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

/** Only the fields sent are changed. Every field may be omitted but none may be set to null. */
export class UpdateActivityDto implements UpdateActivityRequest {
  @ApiPropertyOptional(NAME_PROPERTY)
  @ValidateWhenPresent()
  @IsActivityName()
  name?: string;

  @ApiPropertyOptional(BUDGET_AT_COMPLETION_PROPERTY)
  @ValidateWhenPresent()
  @IsBudgetAtCompletion()
  budgetAtCompletion?: number;

  @ApiPropertyOptional(PLANNED_PERCENT_PROPERTY)
  @ValidateWhenPresent()
  @IsPercent(PLANNED_PERCENT_LABEL)
  plannedPercent?: number;

  @ApiPropertyOptional(ACTUAL_PERCENT_PROPERTY)
  @ValidateWhenPresent()
  @IsPercent(ACTUAL_PERCENT_LABEL)
  actualPercent?: number;

  @ApiPropertyOptional(ACTUAL_COST_PROPERTY)
  @ValidateWhenPresent()
  @IsActualCost()
  actualCost?: number;
}
