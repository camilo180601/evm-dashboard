import { MongoMemoryServer } from 'mongodb-memory-server';

declare global {
  var mongoMemoryServer: MongoMemoryServer | undefined;
}

/** One in-memory MongoDB for the whole run; each test file uses its own database. */
export default async function startMongoMemoryServer(): Promise<void> {
  const server = await MongoMemoryServer.create();
  globalThis.mongoMemoryServer = server;
  process.env.MONGODB_URI = server.getUri();
}
