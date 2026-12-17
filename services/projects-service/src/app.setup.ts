import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { errorMessages } from './common/error-messages';
import { UnexpectedErrorFilter } from './common/unexpected-error.filter';
import { validationException } from './common/validation-error-body';

export const OPENAPI_PATH = 'api-docs';

const OPENAPI_TITLE = 'projects-service';
const OPENAPI_DESCRIPTION =
  'Public REST API of the EVM dashboard. Owns projects and their activities and composes the ' +
  'EVM indicators calculated by evm-service.';
const OPENAPI_VERSION = '1.0.0';
/** Expo web dev server; override with a comma-separated CORS_ORIGINS. */
const DEFAULT_CORS_ORIGINS = 'http://localhost:8081';
const CORS_ORIGINS_SEPARATOR = ',';

function corsOrigins(): string[] {
  return (process.env.CORS_ORIGINS ?? DEFAULT_CORS_ORIGINS)
    .split(CORS_ORIGINS_SEPARATOR)
    .map((origin) => origin.trim());
}

/** Global configuration shared by main.ts and the integration tests. */
export function configureApp(app: INestApplication): void {
  app.enableCors({ origin: corsOrigins() });
  const { httpAdapter } = app.get(HttpAdapterHost);
  app.useGlobalFilters(new UnexpectedErrorFilter(httpAdapter, errorMessages.unexpected));
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: validationException,
    }),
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
