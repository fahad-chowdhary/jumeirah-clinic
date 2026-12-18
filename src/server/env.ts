import "server-only";
import { z } from "zod";

/**
 * Server environment variables, checked once on first use. A missing value fails loudly with
 * its name (never its value), instead of surfacing later as a confusing provider error.
 */
const schema = z.object({
  MONGODB_URI: z.string().startsWith("mongodb", "must be a MongoDB connection string"),
  RESEND_API_KEY: z.string().startsWith("re_", "must be a Resend API key"),
  /**
   * Optional Resend key with full access, used only to read the text of replies (the received
   * emails API). Without it RESEND_API_KEY is tried; a sending-only key cannot read them.
   */
  RESEND_INBOUND_API_KEY: z.string().startsWith("re_", "must be a Resend API key").optional(),
  EMAIL_FROM: z.string().min(3),
  /** Domain for reply addresses, e.g. xxxx.resend.app. Until set, replies are not tracked. */
  INBOUND_DOMAIN: z.string().min(3).optional(),
  /** Public site URL used in email links. On Vercel the production URL is used automatically. */
  APP_URL: z.url().optional(),
  QSTASH_URL: z.url().default("https://qstash.upstash.io"),
  QSTASH_TOKEN: z.string().min(10),
  QSTASH_CURRENT_SIGNING_KEY: z.string().min(10),
  QSTASH_NEXT_SIGNING_KEY: z.string().min(10),
  /** Signing secret of the Resend webhook (whsec_...). Until set, the reply webhook rejects every call. */
  RESEND_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
  /** Optional: lets the sweep job be run by hand with "Authorization: Bearer <secret>". */
  CRON_SECRET: z.string().min(16).optional(),
  /** Vercel Blob store token (vercel_blob_rw_...). Until set, image uploads are turned off. */
  BLOB_READ_WRITE_TOKEN: z.string().startsWith("vercel_blob_rw_", "must be a Vercel Blob read-write token").optional(),
});

type Env = z.infer<typeof schema>;
let cached: Env | undefined;

export function env(): Env {
  if (!cached) {
    const result = schema.safeParse(process.env);
    if (!result.success) {
      const problems = result.error.issues.map((i) => `${i.path.join(".")} (${i.message})`).join(", ");
      throw new Error(`Missing or invalid environment variables: ${problems}`);
    }
    cached = result.data;
  }
  return cached;
}

/** Absolute site URL for links and images inside emails. */
export function appUrl(): string {
  const explicit = env().APP_URL;
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}
