import "server-only";
import { isValidObjectId } from "mongoose";
import { sendInvite } from "../auth/passwordReset";
import { requireAdmin } from "../auth/session";
import { connectDb, isDuplicateKeyError } from "../db";
import { PasswordReset } from "../models/PasswordReset";
import { Session } from "../models/Session";
import { ACTIVE, type Role, User } from "../models/User";

/**
 * Team management. Every function starts with requireAdmin(), so staff cannot use these even by
 * calling the server actions directly.
 *
 * Safety rules:
 * - There must always be at least one active admin: the last one cannot be demoted or deactivated.
 * - Admins cannot demote or deactivate themselves (ask another admin), so nobody locks themselves out.
 * - Deactivating someone ends their sessions at once and cancels any pending invite or reset link.
 */

export type TeamMember = {
  id: string;
  name: string;
  email: string;
  username?: string;
  role: Role;
  status: "invited" | "active" | "deactivated";
  lastLoginAt?: Date;
  invitedBy?: string;
  isYou: boolean;
};

export type TeamResult = { ok: boolean; message: string };

export async function listTeam(): Promise<{ members: TeamMember[]; you: string }> {
  const me = await requireAdmin();
  await connectDb();
  const users = await User.find({}, { name: 1, email: 1, username: 1, role: 1, status: 1, lastLoginAt: 1, invitedBy: 1 })
    .sort({ status: 1, name: 1 })
    .lean();
  return {
    you: me.id,
    members: users.map((u) => ({
      id: String(u._id),
      name: u.name,
      email: u.email,
      username: u.username ?? undefined,
      role: u.role === "admin" ? "admin" : "staff",
      status: u.status === "invited" || u.status === "deactivated" ? u.status : "active",
      lastLoginAt: u.lastLoginAt ?? undefined,
      invitedBy: u.invitedBy ?? undefined,
      isYou: String(u._id) === me.id,
    })),
  };
}

const otherActiveAdmins = (excludeId: string) => User.countDocuments({ _id: { $ne: excludeId }, role: "admin", ...ACTIVE });

/** Which unique field a duplicate-key error was about. */
const duplicateField = (error: unknown) =>
  (error as { keyPattern?: Record<string, unknown> }).keyPattern?.username ? "username" : "email";

export async function inviteMember(input: { name: string; email: string; username?: string; role: Role }): Promise<TeamResult> {
  const me = await requireAdmin();
  await connectDb();
  const email = input.email.trim().toLowerCase();
  let user;
  try {
    user = await User.create({ name: input.name.trim(), email, username: input.username, role: input.role, status: "invited", invitedBy: me.name });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return duplicateField(error) === "username"
        ? { ok: false, message: "That username is already taken." }
        : { ok: false, message: "Someone with that email is already on the team." };
    }
    throw error;
  }
  const sent = await sendInvite({ id: String(user._id), name: user.name, email }, me.name);
  return sent
    ? { ok: true, message: `Invite sent to ${email}. The link expires in 48 hours.` }
    : { ok: false, message: `${email} was added, but the invite email failed. Use "Resend invite" to try again.` };
}

export async function resendInvite(id: string): Promise<TeamResult> {
  const me = await requireAdmin();
  if (!isValidObjectId(id)) return { ok: false, message: "Team member not found." };
  await connectDb();
  const user = await User.findOne({ _id: id, status: "invited" }, { name: 1, email: 1 });
  if (!user) return { ok: false, message: "This person has already set up their account." };
  const sent = await sendInvite({ id, name: user.name, email: user.email }, me.name);
  return sent ? { ok: true, message: `A new invite was sent to ${user.email}.` } : { ok: false, message: "The invite email failed. Please try again." };
}

export async function changeRole(id: string, role: Role): Promise<TeamResult> {
  const me = await requireAdmin();
  if (!isValidObjectId(id)) return { ok: false, message: "Team member not found." };
  if (id === me.id) return { ok: false, message: "You can't change your own role. Ask another admin." };
  await connectDb();
  if (role === "staff" && (await otherActiveAdmins(id)) === 0) {
    return { ok: false, message: "There must always be at least one admin." };
  }
  const updated = await User.updateOne({ _id: id }, { $set: { role } });
  if (updated.matchedCount === 0) return { ok: false, message: "Team member not found." };
  return { ok: true, message: `Role changed to ${role === "admin" ? "Admin" : "Staff"}.` };
}

export async function setActive(id: string, active: boolean): Promise<TeamResult> {
  const me = await requireAdmin();
  if (!isValidObjectId(id)) return { ok: false, message: "Team member not found." };
  if (id === me.id) return { ok: false, message: "You can't deactivate your own account." };
  await connectDb();
  const user = await User.findById(id, { role: 1, status: 1, passwordHash: 1 });
  if (!user) return { ok: false, message: "Team member not found." };

  if (!active) {
    if (user.role === "admin" && (await otherActiveAdmins(id)) === 0) {
      return { ok: false, message: "There must always be at least one admin." };
    }
    await User.updateOne({ _id: id }, { $set: { status: "deactivated" } });
    await Promise.all([Session.deleteMany({ userId: id }), PasswordReset.deleteMany({ userId: id })]);
    return { ok: true, message: "Account deactivated and signed out everywhere." };
  }

  // Reactivate: back to active if they had set a password, otherwise back to invited.
  await User.updateOne({ _id: id }, { $set: { status: user.passwordHash ? "active" : "invited" } });
  return { ok: true, message: user.passwordHash ? "Account reactivated." : 'Account restored as invited. Use "Resend invite".' };
}

/** Sets or removes a username. Anyone's, including your own: it is only a sign-in shortcut. */
export async function changeUsername(id: string, username: string | undefined): Promise<TeamResult> {
  await requireAdmin();
  if (!isValidObjectId(id)) return { ok: false, message: "Team member not found." };
  await connectDb();
  try {
    const updated = await User.updateOne({ _id: id }, username ? { $set: { username } } : { $unset: { username: 1 } });
    if (updated.matchedCount === 0) return { ok: false, message: "Team member not found." };
  } catch (error) {
    if (isDuplicateKeyError(error)) return { ok: false, message: "That username is already taken." };
    throw error;
  }
  return { ok: true, message: username ? `Username set to ${username}.` : "Username removed." };
}
