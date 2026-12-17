import type { ErrorResponse } from '@evm-dashboard/contracts';
import { ApiProperty } from '@nestjs/swagger';

/** Standard NestJS error body (D-019). */
export class ErrorResponseDto implements ErrorResponse {
  @ApiProperty({ description: 'HTTP status code', example: 400 })
  statusCode!: number;

  @ApiProperty({
    description: 'A text, or a list of texts when several validation rules fail',
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: ['activities.0.budgetAtCompletion must be a positive number'],
  })
  message!: string | string[];

  @ApiProperty({ description: 'HTTP status name', example: 'Bad Request' })
  error!: string;
}
