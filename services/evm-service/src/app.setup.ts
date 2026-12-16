import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

export const OPENAPI_PATH = 'api-docs';

const OPENAPI_TITLE = 'evm-service';
const OPENAPI_DESCRIPTION =
  'Stateless service that calculates Earned Value Management (EVM) indicators per activity ' +
  'and consolidated per project. It owns no data: it receives the inputs and returns the indicators.';
const OPENAPI_VERSION = '0.1.0';

/** Global configuration shared by main.ts and the integration tests. */
export function configureApp(app: INestApplication): void {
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
