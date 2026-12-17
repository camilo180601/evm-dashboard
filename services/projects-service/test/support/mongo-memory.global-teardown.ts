export default async function stopMongoMemoryServer(): Promise<void> {
  await globalThis.mongoMemoryServer?.stop();
}
