import "server-only";
import { model, models, type Model, Schema, type Types } from "mongoose";

/**
 * One-time links: "reset" (forgot password, 30 minutes) and "invite" (new team member sets their
 * first password, 48 hours). Like sessions, only a SHA-256 hash of the token is stored, so
 * the database alone cannot be used to reset anyone's password. Records delete themselves when
 * they expire (TTL index), and a used link is deleted at once.
 */
const passwordResetSchema = new Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    purpose: { type: String, enum: ["reset", "invite"], default: "reset" },
    expiresAt: { type: Date, required: true, expires: 0 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

type PasswordResetDoc = {
  tokenHash: string;
  userId: Types.ObjectId;
  purpose: "reset" | "invite";
  expiresAt: Date;
  createdAt: Date;
};
export const PasswordReset: Model<PasswordResetDoc> =
  (models.PasswordReset as Model<PasswordResetDoc>) ?? model<PasswordResetDoc>("PasswordReset", passwordResetSchema);
