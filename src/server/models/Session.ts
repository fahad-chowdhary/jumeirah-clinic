import "server-only";
import { model, models, type Model, Schema, type Types } from "mongoose";

/**
 * Logged-in sessions. The browser holds a random token; only its SHA-256 hash is stored here, so a
 * copy of this collection cannot be used to log in. Logging out deletes the record at once, and
 * MongoDB removes expired records by itself (TTL index on expiresAt).
 */
const sessionSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

type SessionDoc = { tokenHash: string; userId: Types.ObjectId; expiresAt: Date; createdAt: Date };
export const Session: Model<SessionDoc> = (models.Session as Model<SessionDoc>) ?? model<SessionDoc>("Session", sessionSchema);
