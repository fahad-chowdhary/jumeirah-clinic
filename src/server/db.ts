import "server-only";
import mongoose from "mongoose";
import { env } from "./env";

/**
 * One MongoDB connection per server instance. Vercel reuses warm function instances, so the
 * promise is kept on globalThis and shared by every request instead of reconnecting each time.
 */
const globalForDb = globalThis as typeof globalThis & { mongoConnection?: Promise<typeof mongoose> };

export function connectDb(): Promise<typeof mongoose> {
  if (!globalForDb.mongoConnection) {
    globalForDb.mongoConnection = mongoose
      .connect(env().MONGODB_URI, { serverSelectionTimeoutMS: 10_000, maxPoolSize: 5 })
      .catch((error) => {
        // Forget the failed attempt so the next request tries again.
        globalForDb.mongoConnection = undefined;
        throw error;
      });
  }
  return globalForDb.mongoConnection;
}

/** True for MongoDB's "duplicate key" error, raised when a unique index blocks an insert. */
export function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
}
