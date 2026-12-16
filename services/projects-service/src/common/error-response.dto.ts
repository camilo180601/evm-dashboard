import type { ErrorResponse, ValidationErrorResponse } from '@evm-dashboard/contracts';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Standard NestJS error body (D-019). */
export class ErrorResponseDto implements ErrorResponse {
  @ApiProperty({ description: 'HTTP status code', example: 400 })
  statusCode!: number;

  @ApiProperty({
    description: 'A text, or a list of texts when several validation rules fail',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: ['La fecha de corte debe tener el formato AAAA-MM-DD'],
  })
  message!: string | string[];

  @ApiProperty({ description: 'HTTP status name', example: 'Bad Request' })
  error!: string;
}

/** Error body of a 400: the standard fields plus the messages of each field (D-031). */
export class ValidationErrorResponseDto
  extends ErrorResponseDto
  implements ValidationErrorResponse
{
  @ApiPropertyOptional({
    description:
      'Spanish messages of each body field that failed, keyed by field name. Absent when the 400 is about a path parameter.',
    type: 'object',
    additionalProperties: { type: 'array', items: { type: 'string' } },
    example: { statusDate: ['La fecha de corte debe tener el formato AAAA-MM-DD'] },
  })
  errors?: Record<string, string[]>;
}
