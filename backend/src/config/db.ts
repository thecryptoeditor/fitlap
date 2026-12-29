import mongoose from 'mongoose';
import { env } from './env';

let connecting: Promise<typeof mongoose> | null = null;

/**
 * Connects once and reuses the connection. On Lambda the same container handles many
 * requests, so every request after the first skips the connect step entirely.
 */
export async function connectDatabase(uri: string = env.MONGODB_URI): Promise<void> {
  if (mongoose.connection.readyState === 1) return;
  if (!connecting) {
    mongoose.set('strictQuery', true);
    connecting = mongoose
      .connect(uri, {
        autoIndex: !env.isProd,
        // A Lambda container serves one request at a time, so a small pool is enough
        // and keeps us well under the Atlas free tier connection limit.
        maxPoolSize: env.isProd ? 5 : 10,
        serverSelectionTimeoutMS: 8000,
      })
      .catch((err) => {
        connecting = null;
        throw err;
      });
  }
  await connecting;
}

export async function disconnectDatabase(): Promise<void> {
  connecting = null;
  await mongoose.disconnect();
}
