import type { CreateProjectRequest } from '@evm-dashboard/contracts';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional } from 'class-validator';
import {
  DESCRIPTION_PROPERTY,
  IsProjectDescription,
  IsProjectName,
  IsStatusDate,
  NAME_PROPERTY,
  STATUS_DATE_PROPERTY,
} from './project-fields';

export class CreateProjectDto implements CreateProjectRequest {
  @ApiProperty(NAME_PROPERTY)
  @IsProjectName()
  name!: string;

  @ApiPropertyOptional(DESCRIPTION_PROPERTY)
  @IsOptional()
  @IsProjectDescription()
  description?: string | null;

  @ApiProperty(STATUS_DATE_PROPERTY)
  @IsStatusDate()
  statusDate!: string;
}
