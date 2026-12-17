import "server-only";
import { type InferSchemaType, model, models, type Model, Schema } from "mongoose";

/**
 * Dashboard users. There is no sign-up page. The first admin is created with `npm run seed`
 * (scripts/create-admin.mjs); everyone else is invited by an admin from the Team page and sets
 * their own password from the emailed link. Only a slow, salted hash of a password is stored
 * (see auth/password.ts), never the password.
 *
 * Roles: "admin" can do everything, including managing the team. "staff" can view leads and retry
 * failed emails. Roles are enforced on the server (auth/session.ts), not only by hiding links.
 */
const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true },
    /** Optional, lower-case, never contains "@". Sign-in accepts the email or this. */
    username: { type: String, unique: true, sparse: true },
    name: { type: String, required: true },
    /** Empty until an invited user sets their password. */
    passwordHash: { type: String },
    role: { type: String, enum: ["admin", "staff"], default: "staff" },
    /** invited: link sent, no password yet. deactivated: cannot sign in, sessions ended. */
    status: { type: String, enum: ["invited", "active", "deactivated"], default: "active" },
    invitedBy: { type: String },
    /** Wrong passwords in a row. At 5 the account is locked for 30 seconds. */
    failedLogins: { type: Number, default: 0 },
    lockedUntil: Date,
    lastLoginAt: Date,
  },
  { timestamps: true },
);

export type UserDocument = InferSchemaType<typeof userSchema>;
export type Role = "admin" | "staff";
export const ROLES: Record<Role, { label: string; description: string }> = {
  admin: { label: "Admin", description: "Everything, including inviting and managing the team" },
  staff: { label: "Staff", description: "View leads and history, retry failed emails" },
};

/** Accounts created before roles existed have no status: they count as active. */
export const ACTIVE = { status: { $nin: ["invited", "deactivated"] } } as const;
export const User: Model<UserDocument> = (models.User as Model<UserDocument>) ?? model("User", userSchema);
