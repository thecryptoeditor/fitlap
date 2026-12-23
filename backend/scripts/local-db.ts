/**
 * Zero-install local MongoDB for development: runs a real `mongod` binary (downloaded and cached
 * by mongodb-memory-server) on 127.0.0.1:27017 with data persisted in backend/.data/db.
 * Use this OR Docker (docker compose up -d) OR a Homebrew/Atlas MongoDB — they are interchangeable.
 */
import fs from 'fs';
import path from 'path';
import { MongoMemoryServer } from 'mongodb-memory-server';

async function main() {
  const dbPath = path.resolve(__dirname, '../.data/db');
  fs.mkdirSync(dbPath, { recursive: true });
  const server = await MongoMemoryServer.create({
    instance: { port: 27017, ip: '127.0.0.1', dbPath, storageEngine: 'wiredTiger' },
  });
  console.log(`MongoDB running at ${server.getUri()} (data: ${dbPath}). Ctrl+C to stop.`);
  const stop = async () => {
    await server.stop({ doCleanup: false });
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
