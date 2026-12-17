import { ApiBadRequestResponse, ApiInternalServerErrorResponse } from '@nestjs/swagger';
import { ErrorResponseDto } from './error-response.dto';

/** A 400 caused only by a path parameter: the standard body, without errors (D-020, D-031). */
export function ApiMalformedIdResponse(description: string): MethodDecorator & ClassDecorator {
  return ApiBadRequestResponse({ type: ErrorResponseDto, description });
}

/** Any endpoint can fail unexpectedly, for example when MongoDB does not answer. */
export function ApiUnexpectedErrorResponse(): MethodDecorator & ClassDecorator {
  return ApiInternalServerErrorResponse({
    type: ErrorResponseDto,
    description: 'Unexpected error, such as MongoDB not answering. The detail goes to the log.',
  });
}
