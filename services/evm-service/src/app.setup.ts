import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { UnexpectedErrorFilter } from './common/unexpected-error.filter';

export const OPENAPI_PATH = 'api-docs';

const OPENAPI_TITLE = 'evm-service';
const OPENAPI_DESCRIPTION =
  'Stateless service that calculates Earned Value Management (EVM) indicators per activity ' +
  'and consolidated per project. It owns no data: it receives the inputs and returns the indicators.';
const OPENAPI_VERSION = '1.0.0';
/** evm-service is internal, so it answers in English; projects-service never forwards it (D-021, D-031). */
export const UNEXPECTED_ERROR_MESSAGE = 'Unexpected error while calculating the EVM indicators';

/** Global configuration shared by main.ts and the integration tests. */
export function configureApp(app: INestApplication): void {
  const { httpAdapter } = app.get(HttpAdapterHost);
  app.useGlobalFilters(new UnexpectedErrorFilter(httpAdapter, UNEXPECTED_ERROR_MESSAGE));
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }),
  );
}

export function setupOpenApi(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle(OPENAPI_TITLE)
    .setDescription(OPENAPI_DESCRIPTION)
    .setVersion(OPENAPI_VERSION)
    .build();
  SwaggerModule.setup(OPENAPI_PATH, app, () => SwaggerModule.createDocument(app, config));
}
