import { ValidateIf } from 'class-validator';

/**
 * Partial updates: skips validation only when the field is absent. Unlike IsOptional, a null
 * value is still validated, so it is rejected with 400 instead of reaching the database.
 */
export function ValidateWhenPresent(): PropertyDecorator {
  return ValidateIf((_object: object, value: unknown) => value !== undefined);
}
