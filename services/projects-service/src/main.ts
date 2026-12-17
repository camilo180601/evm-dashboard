import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp, setupOpenApi } from './app.setup';

const DEFAULT_PORT = 3000;

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  configureApp(app);
  setupOpenApi(app);
  await app.listen(Number(process.env.PROJECTS_SERVICE_PORT ?? DEFAULT_PORT));
}

void bootstrap();
