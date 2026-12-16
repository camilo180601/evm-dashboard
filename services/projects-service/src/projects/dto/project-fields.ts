import { applyDecorators } from '@nestjs/common';
import type { ApiPropertyOptions } from '@nestjs/swagger';
import { IsISO8601, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';

const NAME_MAX_LENGTH = 120;
const DESCRIPTION_MAX_LENGTH = 500;
const STATUS_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export const NAME_PROPERTY: ApiPropertyOptions = {
  description: 'Project name',
  maxLength: NAME_MAX_LENGTH,
  example: 'Portal de clientes',
};

export const DESCRIPTION_PROPERTY: ApiPropertyOptions = {
  type: String,
  description: 'Optional description; null clears it',
  maxLength: DESCRIPTION_MAX_LENGTH,
  nullable: true,
  example: 'Rediseño del portal de autogestión',
};

export const STATUS_DATE_PROPERTY: ApiPropertyOptions = {
  description:
    'Status (cut-off) date the planned and actual percentages refer to, as YYYY-MM-DD (D-004)',
  format: 'date',
  example: '2026-12-15',
};

export function IsProjectName(): PropertyDecorator {
  return applyDecorators(IsString(), IsNotEmpty(), MaxLength(NAME_MAX_LENGTH));
}

export function IsProjectDescription(): PropertyDecorator {
  return applyDecorators(IsString(), MaxLength(DESCRIPTION_MAX_LENGTH));
}

export function IsStatusDate(): PropertyDecorator {
  return applyDecorators(
    Matches(STATUS_DATE_PATTERN, { message: 'statusDate must be a date in YYYY-MM-DD format' }),
    IsISO8601({ strict: true }, { message: 'statusDate must be an existing calendar date' }),
  );
}
