import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { isValidObjectId } from "mongoose";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connectDb } from "../db";
import { Session } from "../models/Session";
import { ACTIVE, type Role, User } from "../models/User";

/**
 * Session handling for the dashboard (the "data access layer"): every page and action calls
 * requireUser() or requireAdmin() itself, so nothing relies on a check made somewhere else, and
 * hiding a link in the menu is never the only protection.
 */
const SESSION_HOURS = 8;
const isProduction = process.env.NODE_ENV === "production";
// "__Host-" makes browsers refuse the cookie unless it is Secure, host-only and path "/".
const COOKIE = isProduction ? "__Host-jac_admin" : "jac_admin";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export type CurrentUser = { id: string; name: string; email: string; role: Role };

export async function createSession(userId: string): Promise<void> {
  await connectDb();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_HOURS * 3_600_000);
  await Session.create({ tokenHash: hashToken(token), userId, expiresAt });
  (await cookies()).set(COOKIE, token, {
    httpOnly: true, // not readable from JavaScript
    secure: isProduction, // HTTPS only on the live site
    sameSite: "lax", // not sent with cross-site form posts
    path: "/",
    expires: expiresAt,
  });
}

/** The signed-in user, or null. A deactivated account stops working at once. */
export async function getUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  // The expiry check below reads the clock: tell Next.js this is request-time work, not prerender.
  await io();
  await connectDb();
  const session = await Session.findOne({ tokenHash: hashToken(token), expiresAt: { $gt: new Date() } }).lean();
  if (!session || !isValidObjectId(session.userId)) return null;
  const user = await User.findOne({ _id: session.userId, ...ACTIVE }, { name: 1, email: 1, role: 1 }).lean();
  if (!user) return null;
  return { id: String(user._id), name: user.name, email: user.email, role: user.role === "admin" ? "admin" : "staff" };
}

/** Any signed-in user (admin or staff); anyone else is sent to the sign-in page. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getUser();
  if (!user) redirect("/admin/login");
  return user;
}

/** Admins only. Staff who reach an admin-only page or action are sent back to the leads list. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/admin");
  return user;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE)?.value;
  if (token) {
    await connectDb();
    await Session.deleteOne({ tokenHash: hashToken(token) });
  }
  store.delete(COOKIE);
}
