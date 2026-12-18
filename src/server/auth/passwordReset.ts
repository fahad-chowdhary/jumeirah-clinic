import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { connectDb } from "../db";
import { sendEmail } from "../email/send";
import { inviteEmail, passwordResetEmail } from "../email/templates";
import { appUrl } from "../env";
import { PasswordReset } from "../models/PasswordReset";
import { Session } from "../models/Session";
import { ACTIVE, User } from "../models/User";
import { rateLimit } from "../rateLimit";
import { hashPassword } from "./password";

export const RESET_LINK_MINUTES = 5;
export const INVITE_LINK_HOURS = 48;
export const MIN_PASSWORD_LENGTH = 8;

const hashToken = (token: string) =>
  createHash("sha256").update(token).digest("hex");

/**
 * Starts a reset. The answer is the same whether or not the email belongs to an admin, so the
 * form cannot be used to discover staff email addresses. At most 3 reset emails per address per
 * 15 minutes, so the form cannot be used to flood someone's inbox.
 */
export async function requestPasswordReset(rawEmail: string): Promise<void> {
  const email = rawEmail.trim().toLowerCase();
  await connectDb();

  const perEmail = await rateLimit({
    key: `reset:email:${createHash("sha256").update(email).digest("hex").slice(0, 32)}`,
    limit: 3,
    windowSeconds: 15 * 60,
  });
  if (!perEmail.ok) return;

  const user = await User.findOne({ email, ...ACTIVE }, { name: 1, email: 1 });
  if (!user) return;

  const { url: resetUrl, tokenHash } = await issueLink(
    String(user._id),
    "reset",
  );
  try {
    await sendEmail({
      to: user.email,
      ...passwordResetEmail({
        appUrl: appUrl(),
        name: user.name,
        resetUrl,
        minutes: RESET_LINK_MINUTES,
      }),
      idempotencyKey: `password-reset-${tokenHash.slice(0, 32)}`,
      tags: [{ name: "type", value: "password_reset" }],
    });
  } catch (error) {
    console.error(
      "[password-reset] Email failed:",
      error instanceof Error ? error.message : error,
    );
  }
}

/**
 * Creates a one-time link for a user. A new link replaces any earlier one for that user, so only
 * the latest email works. Only the hash of the token is stored.
 */
export async function issueLink(
  userId: string,
  purpose: "reset" | "invite",
): Promise<{ url: string; tokenHash: string }> {
  await connectDb();
  await PasswordReset.deleteMany({ userId });
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  const lifetime =
    purpose === "invite"
      ? INVITE_LINK_HOURS * 3_600_000
      : RESET_LINK_MINUTES * 60_000;
  await PasswordReset.create({
    tokenHash,
    userId,
    purpose,
    expiresAt: new Date(Date.now() + lifetime),
  });
  return { url: `${appUrl()}/admin/reset-password?token=${token}`, tokenHash };
}

/** Emails a team invite. Returns false if the email could not be sent. */
export async function sendInvite(
  user: { id: string; name: string; email: string },
  invitedBy: string,
): Promise<boolean> {
  const { url, tokenHash } = await issueLink(user.id, "invite");
  try {
    await sendEmail({
      to: user.email,
      ...inviteEmail({
        appUrl: appUrl(),
        name: user.name,
        invitedBy,
        setupUrl: url,
        hours: INVITE_LINK_HOURS,
      }),
      idempotencyKey: `invite-${tokenHash.slice(0, 32)}`,
      tags: [{ name: "type", value: "invite" }],
    });
    return true;
  } catch (error) {
    console.error(
      "[invite] Email failed:",
      error instanceof Error ? error.message : error,
    );
    return false;
  }
}

/** What a link is for, or null when it does not exist or has expired. */
export async function linkPurpose(
  token: string,
): Promise<"reset" | "invite" | null> {
  if (!/^[\w-]{40,64}$/.test(token)) return null;
  await connectDb();
  const link = await PasswordReset.findOne(
    { tokenHash: hashToken(token), expiresAt: { $gt: new Date() } },
    { purpose: 1 },
  ).lean();
  return link ? (link.purpose ?? "reset") : null;
}

export type ResetResult =
  | { ok: true; purpose: "reset" | "invite" }
  | { ok: false; reason: "invalid_link" };

/**
 * Sets the new password (forgot password) or the first password (invite). The link is deleted in the same step that reads it, so it can only be
 * used once even if submitted twice. Every existing session for the account is ended, and any
 * lockout is cleared.
 */
export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<ResetResult> {
  if (!/^[\w-]{40,64}$/.test(token))
    return { ok: false, reason: "invalid_link" };
  await connectDb();
  const reset = await PasswordReset.findOneAndDelete({
    tokenHash: hashToken(token),
    expiresAt: { $gt: new Date() },
  });
  if (!reset) return { ok: false, reason: "invalid_link" };

  // Never revive a deactivated account through an old link.
  const updated = await User.updateOne(
    { _id: reset.userId, status: { $ne: "deactivated" } },
    {
      $set: {
        passwordHash: await hashPassword(newPassword),
        failedLogins: 0,
        status: "active",
      },
      $unset: { lockedUntil: 1 },
    },
  );
  if (updated.matchedCount === 0) return { ok: false, reason: "invalid_link" };
  await Session.deleteMany({ userId: reset.userId });
  return { ok: true, purpose: reset.purpose ?? "reset" };
}
