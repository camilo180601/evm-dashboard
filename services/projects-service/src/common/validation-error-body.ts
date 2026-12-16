import { BadRequestException, HttpStatus, type ValidationError } from '@nestjs/common';
import type { ValidationErrorResponse } from '@evm-dashboard/contracts';
import { validationMessages } from './validation-messages';

/** class-validator reports a property forbidden by forbidNonWhitelisted with this constraint. */
const UNKNOWN_FIELD_CONSTRAINT = 'whitelistValidation';
const BAD_REQUEST_ERROR = 'Bad Request';
const PATH_SEPARATOR = '.';

function messagesOf(error: ValidationError): string[] {
  return Object.entries(error.constraints ?? {}).map(([constraint, message]) =>
    constraint === UNKNOWN_FIELD_CONSTRAINT
      ? validationMessages.unknownField(error.property)
      : message,
  );
}

/** Flattens nested errors into entries keyed by their dotted path, such as activities.0.name. */
function fieldEntries(errors: ValidationError[], parentPath = ''): [string, string[]][] {
  return errors.flatMap((error) => {
    const path =
      parentPath === '' ? error.property : `${parentPath}${PATH_SEPARATOR}${error.property}`;
    const own: [string, string[]][] =
      error.constraints === undefined ? [] : [[path, messagesOf(error)]];
    return [...own, ...fieldEntries(error.children ?? [], path)];
  });
}

/**
 * The standard NestJS error body (D-019) plus errors, the messages of each field, so the app can
 * mark the field that failed (D-031).
 */
export function validationErrorBody(errors: ValidationError[]): ValidationErrorResponse {
  const entries = fieldEntries(errors);
  return {
    statusCode: HttpStatus.BAD_REQUEST,
    message: entries.flatMap(([, messages]) => messages),
    error: BAD_REQUEST_ERROR,
    errors: Object.fromEntries(entries),
  };
}

export function validationException(errors: ValidationError[]): BadRequestException {
  return new BadRequestException(validationErrorBody(errors));
}
