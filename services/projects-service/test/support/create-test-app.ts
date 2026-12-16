import type { INestApplication } from '@nestjs/common';
import { getConnectionToken } from '@nestjs/mongoose';
import { Test } from '@nestjs/testing';
import type { Connection } from 'mongoose';
import type { App } from 'supertest/types';
import { AppModule } from '../../src/app.module';
import { configureApp, setupOpenApi } from '../../src/app.setup';

export interface TestApp {
  app: INestApplication<App>;
  /** Empties every collection so each test starts from a known state. */
  clearDatabase: () => Promise<void>;
  /** Drops the test file's database and closes the application. */
  close: () => Promise<void>;
}

function databaseUri(databaseName: string): string {
  const uri = new URL(process.env.MONGODB_URI ?? '');
  uri.pathname = `/${databaseName}`;
  return uri.toString();
}

/**
 * Boots the whole application with the same global configuration as main.ts, against its own
 * database in the in-memory MongoDB started by the Jest global setup.
 */
export async function createTestApp(databaseName: string): Promise<TestApp> {
  process.env.MONGODB_URI = databaseUri(databaseName);
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>();
  configureApp(app);
  setupOpenApi(app);
  await app.init();
  const connection = app.get<Connection>(getConnectionToken());

  return {
    app,
    clearDatabase: async () => {
      await Promise.all(
        Object.values(connection.collections).map((collection) => collection.deleteMany({})),
      );
    },
    close: async () => {
      await connection.dropDatabase();
      await app.close();
    },
  };
}
