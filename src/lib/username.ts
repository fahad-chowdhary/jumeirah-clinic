import { z } from "zod";

/**
 * Usernames are an optional second way to sign in (email always works, and is still needed for
 * invites and password resets). They never contain "@", so the sign-in form can tell an email
 * from a username without guessing.
 */
export const USERNAME_HINT = "3–30 characters: letters, numbers, dots, dashes or underscores. No @.";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9][a-z0-9._-]{2,29}$/, `Username: ${USERNAME_HINT}`);

/** An empty field means "no username". */
export const optionalUsername = z.union([z.literal("").transform(() => undefined), usernameSchema]).optional();
