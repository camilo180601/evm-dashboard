import {
  type ArgumentsHost,
  Catch,
  type HttpServer,
  HttpException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';

/**
 * An error that is not an HttpException, such as the database not answering, gets the standard
 * NestJS body { statusCode, message, error } (D-019) with a message of this service, instead of the
 * default { statusCode, message: 'Internal server error' }. The error itself goes to the log.
 */
@Catch()
export class UnexpectedErrorFilter extends BaseExceptionFilter {
  private readonly logger = new Logger(UnexpectedErrorFilter.name);

  constructor(
    applicationRef: HttpServer,
    private readonly unexpectedErrorMessage: string,
  ) {
    super(applicationRef);
  }

  override catch(exception: unknown, host: ArgumentsHost): void {
    super.catch(this.toHttpException(exception), host);
  }

  private toHttpException(exception: unknown): HttpException {
    if (exception instanceof HttpException) {
      return exception;
    }
    this.logger.error(exception);
    return new InternalServerErrorException(this.unexpectedErrorMessage);
  }
}
