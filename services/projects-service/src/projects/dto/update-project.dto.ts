import type { UpdateProjectRequest } from '@evm-dashboard/contracts';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import { ValidateWhenPresent } from '../../common/validate-when-present.decorator';
import {
  DESCRIPTION_PROPERTY,
  IsProjectDescription,
  IsProjectName,
  IsStatusDate,
  NAME_PROPERTY,
  STATUS_DATE_PROPERTY,
} from './project-fields';

/** Only the fields sent are changed. name and statusDate may be omitted but not set to null. */
export class UpdateProjectDto implements UpdateProjectRequest {
  @ApiPropertyOptional(NAME_PROPERTY)
  @ValidateWhenPresent()
  @IsProjectName()
  name?: string;

  @ApiPropertyOptional(DESCRIPTION_PROPERTY)
  @IsOptional()
  @IsProjectDescription()
  description?: string | null;

  @ApiPropertyOptional(STATUS_DATE_PROPERTY)
  @ValidateWhenPresent()
  @IsStatusDate()
  statusDate?: string;
}
