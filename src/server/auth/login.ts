import "server-only";
import { connectDb } from "../db";
import { ACTIVE, User } from "../models/User";
import { decoyHash, verifyPassword } from "./password";

export const MAX_FAILURES = 5;
export const LOCK_SECONDS = 30;

export type LoginResult =
  | { ok: true; userId: string }
  | { ok: false; reason: "invalid" }
  | { ok: false; reason: "locked"; retryAfterSeconds: number };

/**
 * Checks an email or username, and a password. Input containing "@" is an email; anything else is
 * a username (usernames cannot contain "@").
 * - Unknown emails still run a full password check, so response time does not reveal which emails exist.
 * - Five wrong passwords in a row lock the account for 30 seconds.
 * - The caller shows the same message for an unknown email and a wrong password. Invited
 *   (no password yet) and deactivated accounts are treated like unknown emails.
 */
export async function checkCredentials(login: string, password: string): Promise<LoginResult> {
  await connectDb();
  const id = login.trim().toLowerCase();
  const user = await User.findOne({ ...(id.includes("@") ? { email: id } : { username: id }), ...ACTIVE });
  if (!user?.passwordHash) {
    await verifyPassword(password, await decoyHash());
    return { ok: false, reason: "invalid" };
  }

  const lockedFor = user.lockedUntil ? Math.ceil((user.lockedUntil.getTime() - Date.now()) / 1000) : 0;
  if (lockedFor > 0) return { ok: false, reason: "locked", retryAfterSeconds: lockedFor };

  if (!(await verifyPassword(password, user.passwordHash))) {
    const failures = (user.failedLogins ?? 0) + 1;
    const lock = failures >= MAX_FAILURES;
    await User.updateOne(
      { _id: user._id },
      lock
        ? { $set: { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_SECONDS * 1000) } }
        : { $set: { failedLogins: failures } },
    );
    return lock ? { ok: false, reason: "locked", retryAfterSeconds: LOCK_SECONDS } : { ok: false, reason: "invalid" };
  }

  await User.updateOne({ _id: user._id }, { $set: { failedLogins: 0, lastLoginAt: new Date() }, $unset: { lockedUntil: 1 } });
  return { ok: true, userId: String(user._id) };
}
