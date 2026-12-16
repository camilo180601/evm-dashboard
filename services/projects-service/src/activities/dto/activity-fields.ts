import { applyDecorators } from '@nestjs/common';
import type { ApiPropertyOptions } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsPositive, IsString, Max, MaxLength, Min } from 'class-validator';

const NAME_MAX_LENGTH = 120;
const MIN_PERCENT = 0;
const MAX_PERCENT = 100;
const MIN_ACTUAL_COST = 0;
const FINITE_NUMBER = { allowNaN: false, allowInfinity: false };

export const NAME_PROPERTY: ApiPropertyOptions = {
  description: 'Activity name',
  maxLength: NAME_MAX_LENGTH,
  example: 'Diseño',
};

export const BUDGET_AT_COMPLETION_PROPERTY: ApiPropertyOptions = {
  description: 'Budget at completion (BAC). Must be greater than 0.',
  exclusiveMinimum: true,
  minimum: 0,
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
  return applyDecorators(IsString(), IsNotEmpty(), MaxLength(NAME_MAX_LENGTH));
}

export function IsBudgetAtCompletion(): PropertyDecorator {
  return applyDecorators(IsNumber(FINITE_NUMBER), IsPositive());
}

export function IsPercent(): PropertyDecorator {
  return applyDecorators(IsNumber(FINITE_NUMBER), Min(MIN_PERCENT), Max(MAX_PERCENT));
}

export function IsActualCost(): PropertyDecorator {
  return applyDecorators(IsNumber(FINITE_NUMBER), Min(MIN_ACTUAL_COST));
}
