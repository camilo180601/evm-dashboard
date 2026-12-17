import { applyDecorators } from '@nestjs/common';
import type { ApiPropertyOptions } from '@nestjs/swagger';
import { IsISO8601, IsNotEmpty, IsString, Matches, MaxLength } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

const NAME_MAX_LENGTH = 120;
const DESCRIPTION_MAX_LENGTH = 500;
const STATUS_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const NAME_LABEL = 'El nombre';
const DESCRIPTION_LABEL = 'La descripción';
const STATUS_DATE_LABEL = 'La fecha de corte';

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
  return applyDecorators(
    IsString({ message: validationMessages.text(NAME_LABEL) }),
    IsNotEmpty({ message: validationMessages.notEmpty(NAME_LABEL) }),
    MaxLength(NAME_MAX_LENGTH, {
      message: validationMessages.maxLength(NAME_LABEL, NAME_MAX_LENGTH),
    }),
  );
}

export function IsProjectDescription(): PropertyDecorator {
  return applyDecorators(
    IsString({ message: validationMessages.text(DESCRIPTION_LABEL) }),
    MaxLength(DESCRIPTION_MAX_LENGTH, {
      message: validationMessages.maxLength(DESCRIPTION_LABEL, DESCRIPTION_MAX_LENGTH),
    }),
  );
}

export function IsStatusDate(): PropertyDecorator {
  return applyDecorators(
    Matches(STATUS_DATE_PATTERN, { message: validationMessages.dateFormat(STATUS_DATE_LABEL) }),
    IsISO8601({ strict: true }, { message: validationMessages.calendarDate(STATUS_DATE_LABEL) }),
  );
}
