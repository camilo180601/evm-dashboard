import { applyDecorators } from '@nestjs/common';
import type { ApiPropertyOptions } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, IsString, Max, MaxLength, Min } from 'class-validator';
import { validationMessages } from '../../common/validation-messages';

const NAME_MAX_LENGTH = 120;
const BUDGET_AT_COMPLETION_EXCLUSIVE_MINIMUM = 0;
const MIN_PERCENT = 0;
const MAX_PERCENT = 100;
const MIN_ACTUAL_COST = 0;
const FINITE_NUMBER = { allowNaN: false, allowInfinity: false };
const NAME_LABEL = 'El nombre';
const BUDGET_AT_COMPLETION_LABEL = 'El presupuesto (BAC)';
export const PLANNED_PERCENT_LABEL = 'El % planificado';
export const ACTUAL_PERCENT_LABEL = 'El % real';
const ACTUAL_COST_LABEL = 'El costo real (AC)';

export const NAME_PROPERTY: ApiPropertyOptions = {
  description: 'Activity name',
  maxLength: NAME_MAX_LENGTH,
  example: 'Diseño',
};

export const BUDGET_AT_COMPLETION_PROPERTY: ApiPropertyOptions = {
  description: 'Budget at completion (BAC). Must be greater than 0.',
  exclusiveMinimum: true,
  minimum: BUDGET_AT_COMPLETION_EXCLUSIVE_MINIMUM,
  example: 10000,
};

export const PLANNED_PERCENT_PROPERTY: ApiPropertyOptions = {
  description: 'Planned progress at the project status date, from 0 to 100',
  minimum: MIN_PERCENT,
  maximum: MAX_PERCENT,
  example: 50,
};

export const ACTUAL_PERCENT_PROPERTY: ApiPropertyOptions = {
  description: 'Actual progress completed, from 0 to 100',
  minimum: MIN_PERCENT,
  maximum: MAX_PERCENT,
  example: 60,
};

export const ACTUAL_COST_PROPERTY: ApiPropertyOptions = {
  description: 'Actual cost (AC) incurred to date. 0 or more.',
  minimum: MIN_ACTUAL_COST,
  example: 4800,
};

/** Validation rules of D-005, the same ones evm-service applies to its own input. */
export function IsActivityName(): PropertyDecorator {
  return applyDecorators(
    IsString({ message: validationMessages.text(NAME_LABEL) }),
    IsNotEmpty({ message: validationMessages.notEmpty(NAME_LABEL) }),
    MaxLength(NAME_MAX_LENGTH, {
      message: validationMessages.maxLength(NAME_LABEL, NAME_MAX_LENGTH),
    }),
  );
}

export function IsBudgetAtCompletion(): PropertyDecorator {
  return applyDecorators(
    IsNumber(FINITE_NUMBER, { message: validationMessages.number(BUDGET_AT_COMPLETION_LABEL) }),
    IsPositive({ message: validationMessages.positive(BUDGET_AT_COMPLETION_LABEL) }),
  );
}

export function IsPercent(label: string): PropertyDecorator {
  return applyDecorators(
    IsNumber(FINITE_NUMBER, { message: validationMessages.number(label) }),
    Min(MIN_PERCENT, { message: validationMessages.min(label, MIN_PERCENT) }),
    Max(MAX_PERCENT, { message: validationMessages.max(label, MAX_PERCENT) }),
  );
}

export function IsActualCost(): PropertyDecorator {
  return applyDecorators(
    IsNumber(FINITE_NUMBER, { message: validationMessages.number(ACTUAL_COST_LABEL) }),
    Min(MIN_ACTUAL_COST, { message: validationMessages.min(ACTUAL_COST_LABEL, MIN_ACTUAL_COST) }),
  );
}
