import "server-only";
import { createHash } from "node:crypto";
import mongoose from "mongoose";
import { connectDb } from "./db";

/**
 * Reusable rate limiter: "at most `limit` requests per `windowSeconds` for this key".
 *
 * Why MongoDB and not memory: on Vercel the app runs as many short-lived copies at once, so a
 * counter in memory would be per copy and easy to get round. The count lives in MongoDB, which
 * every copy shares.
 *
 * How: a sliding window. Each key has one document holding the times of its recent requests.
 * A single atomic update drops times older than the window, then records the new request only
 * if fewer than `limit` remain. Two requests arriving together cannot both squeeze through,
 * and the limit holds over any 60 seconds, not just within each clock minute. Documents delete
 * themselves once the window has passed (TTL index).
 */

export type RateLimitResult = { ok: boolean; remaining: number; retryAfterSeconds: number };

const COLLECTION = "ratelimits";
let indexReady: Promise<unknown> | undefined;

export async function rateLimit({
  key,
  limit,
  windowSeconds,
}: {
  key: string;
  limit: number;
  windowSeconds: number;
}): Promise<RateLimitResult> {
  try {
    await connectDb();
    const collection = mongoose.connection.db!.collection<{ _id: string; hits: Date[]; allowed: boolean; expiresAt: Date }>(COLLECTION);
    indexReady ??= collection.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await indexReady;

    const now = new Date();
    const cutoff = new Date(now.getTime() - windowSeconds * 1000);
    const doc = await collection.findOneAndUpdate(
      { _id: key },
      [
        { $set: { hits: { $filter: { input: { $ifNull: ["$hits", []] }, cond: { $gt: ["$$this", cutoff] } } } } },
        { $set: { allowed: { $lt: [{ $size: "$hits" }, limit] } } },
        {
          $set: {
            hits: { $cond: ["$allowed", { $concatArrays: ["$hits", [now]] }, "$hits"] },
            expiresAt: new Date(now.getTime() + windowSeconds * 1000),
          },
        },
      ],
      { upsert: true, returnDocument: "after" },
    );

    const hits = doc?.hits ?? [];
    if (doc?.allowed) return { ok: true, remaining: Math.max(0, limit - hits.length), retryAfterSeconds: 0 };
    const oldest = Math.min(...hits.map((d) => new Date(d).getTime()));
    return { ok: false, remaining: 0, retryAfterSeconds: Math.max(1, Math.ceil((oldest + windowSeconds * 1000 - now.getTime()) / 1000)) };
  } catch (error) {
    // If the limiter itself cannot run, let the request through rather than block real patients.
    console.error("[rate-limit] Check failed, allowing request:", error instanceof Error ? error.message : error);
    return { ok: true, remaining: limit, retryAfterSeconds: 0 };
  }
}

/**
 * Who is calling. On Vercel the platform sets x-forwarded-for itself (a client cannot spoof the
 * first entry there). The address is hashed so no raw IP addresses are stored.
 */
export function clientKey(request: Request | Headers, scope: string): string {
  const headers = request instanceof Headers ? request : request.headers;
  const ip = headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "unknown";
  return `${scope}:ip:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}`;
}

/** A standard 429 response with a Retry-After header. */
export function tooManyRequests(result: RateLimitResult, message?: string): Response {
  return Response.json(
    { message: message ?? `Too many requests. Please wait ${result.retryAfterSeconds} seconds and try again.` },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
  );
}
