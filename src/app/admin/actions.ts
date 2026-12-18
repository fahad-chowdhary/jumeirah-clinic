"use server";

import { refresh, updateTag } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { isSectionKey } from "@/lib/siteContent";
import { optionalUsername } from "@/lib/username";
import { checkCredentials } from "@/server/auth/login";
import {
  MIN_PASSWORD_LENGTH,
  requestPasswordReset,
  resetPassword,
  RESET_LINK_MINUTES,
} from "@/server/auth/passwordReset";
import {
  createSession,
  destroySession,
  requireAdmin,
} from "@/server/auth/session";
import { contentTag, resetSection, saveSection } from "@/server/content";
import { isLocale } from "@/i18n/config";
import { registerBrochure, restoreDefaultBrochure } from "@/server/brochure";
import { deleteMedia, type MediaResult, registerUpload } from "@/server/media";
import { SETTING_LIMITS, saveSettings } from "@/server/settings";
import { clientKey, rateLimit } from "@/server/rateLimit";
import { type RetryKind, retryEmail } from "@/server/services/admin";
import {
  changeRole,
  changeUsername,
  inviteMember,
  resendInvite,
  setActive,
} from "@/server/services/team";

/**
 * Server Actions are public endpoints like any API route, so each one checks its own input and
 * (through the admin service) its own session. Nothing trusts the browser.
 */

/** What was typed is sent back so the form can keep it (React resets a form after its action runs). */
export type FormState = {
  ok?: boolean;
  message?: string;
  email?: string;
  login?: string;
} | null;

const loginSchema = z.object({
  login: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(200),
});

export async function loginAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const login = String(formData.get("login") ?? "").slice(0, 254);
  const parsed = loginSchema.safeParse({
    login,
    password: formData.get("password"),
  });
  if (!parsed.success)
    return {
      ok: false,
      message: "Please enter your email or username, and your password.",
      login,
    };

  // Per visitor, across all accounts: stops someone trying many email addresses from one place.
  const limited = await rateLimit({
    key: clientKey(await headers(), "login"),
    limit: 10,
    windowSeconds: 60,
  });
  if (!limited.ok) {
    return {
      ok: false,
      message: `Too many sign-in attempts. Please wait ${limited.retryAfterSeconds} seconds.`,
      login,
    };
  }

  const result = await checkCredentials(
    parsed.data.login,
    parsed.data.password,
  );
  if (!result.ok) {
    return {
      ok: false,
      message:
        result.reason === "locked"
          ? `Too many wrong passwords. For your security, please wait ${result.retryAfterSeconds} seconds and try again.`
          : "Incorrect email, username or password.",
      login,
    };
  }
  await createSession(result.userId);
  redirect("/admin");
}

const forgotSchema = z.object({ email: z.email().max(254) });

/** Always answers the same way, whether or not the email belongs to an admin. */
export async function forgotPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .slice(0, 254);
  const parsed = forgotSchema.safeParse({ email });
  if (!parsed.success)
    return { ok: false, message: "Please enter a valid email address.", email };

  const limited = await rateLimit({
    key: clientKey(await headers(), "forgot"),
    limit: 3,
    windowSeconds: 60,
  });
  if (!limited.ok)
    return {
      ok: false,
      message: `Please wait ${limited.retryAfterSeconds} seconds before trying again.`,
      email,
    };

  await requestPasswordReset(parsed.data.email);
  return {
    ok: true,
    message: `If that email belongs to a dashboard account, a reset link is on its way. It expires in ${RESET_LINK_MINUTES} minutes.`,
  };
}

const resetSchema = z
  .object({
    token: z.string().min(1).max(100),
    password: z
      .string()
      .min(
        MIN_PASSWORD_LENGTH,
        `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
      )
      .max(200, "Use 200 characters or fewer."),
    confirm: z.string(),
  })
  .refine((v) => v.password === v.confirm, {
    message: "The two passwords do not match.",
    path: ["confirm"],
  });

export async function resetPasswordAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = resetSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });
  if (!parsed.success)
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Please check the form.",
    };

  const result = await resetPassword(parsed.data.token, parsed.data.password);
  if (!result.ok)
    return {
      ok: false,
      message:
        "This reset link has expired or was already used. Please request a new one.",
    };
  redirect(
    result.purpose === "invite"
      ? "/admin/login?reset=welcome"
      : "/admin/login?reset=done",
  );
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect("/admin/login");
}

const retrySchema = z.object({
  id: z.string().regex(/^[a-f0-9]{24}$/),
  kind: z.enum(["initial", "followUp", "thankYou"]),
});

export async function retryAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const parsed = retrySchema.safeParse({
    id: formData.get("id"),
    kind: formData.get("kind"),
  });
  if (!parsed.success) return { ok: false, message: "Invalid request." };
  const result = await retryEmail(
    parsed.data.id,
    parsed.data.kind as RetryKind,
  );
  refresh();
  return result;
}

// ---- Team (admins only: each service function calls requireAdmin itself) ----

const objectId = z.string().regex(/^[a-f0-9]{24}$/);
const role = z.enum(["admin", "staff"]);

export type InviteState = {
  ok?: boolean;
  message?: string;
  email?: string;
  name?: string;
  username?: string;
  role?: string;
} | null;

const inviteSchema = z.object({
  name: z.string().trim().min(2, "Please enter their name.").max(80),
  email: z.email("Please enter a valid email address.").max(254),
  username: optionalUsername,
  role,
});

export async function inviteAction(
  _prev: InviteState,
  formData: FormData,
): Promise<InviteState> {
  const values = {
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? "").trim(),
    username: String(formData.get("username") ?? "").trim(),
    role: String(formData.get("role") ?? "staff"),
  };
  const parsed = inviteSchema.safeParse(values);
  if (!parsed.success)
    return { ok: false, message: parsed.error.issues[0]?.message, ...values };
  const result = await inviteMember(parsed.data);
  refresh();
  // Keep what was typed if it failed; clear the form if it worked.
  return result.ok ? result : { ...result, ...values };
}

export async function teamAction(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const id = objectId.safeParse(formData.get("id"));
  if (!id.success) return { ok: false, message: "Invalid request." };
  const intent = formData.get("intent");
  let result;
  if (intent === "role") {
    const parsed = role.safeParse(formData.get("role"));
    if (!parsed.success) return { ok: false, message: "Invalid role." };
    result = await changeRole(id.data, parsed.data);
  } else if (intent === "deactivate" || intent === "reactivate") {
    result = await setActive(id.data, intent === "reactivate");
  } else if (intent === "username") {
    const parsed = optionalUsername.safeParse(
      String(formData.get("username") ?? ""),
    );
    if (!parsed.success)
      return {
        ok: false,
        message: parsed.error.issues[0]?.message ?? "Invalid username.",
      };
    result = await changeUsername(id.data, parsed.data);
  } else if (intent === "resend") {
    result = await resendInvite(id.data);
  } else {
    return { ok: false, message: "Invalid request." };
  }
  refresh();
  return result;
}

// ---- Settings (admins only) ----

const settingsSchema = z.object({
  followUpDelayMinutes: z.coerce
    .number({ error: "Enter the follow-up delay in minutes." })
    .int("Use whole minutes.")
    .min(
      SETTING_LIMITS.followUpDelayMinutes.min,
      `The delay must be at least ${SETTING_LIMITS.followUpDelayMinutes.min} minute.`,
    )
    .max(
      SETTING_LIMITS.followUpDelayMinutes.max,
      "The delay can be at most 1,440 minutes (24 hours).",
    ),
});

export type SettingsState = {
  ok?: boolean;
  message?: string;
  followUpDelayMinutes?: string;
} | null;

export async function saveSettingsAction(
  _prev: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const admin = await requireAdmin();
  const raw = String(formData.get("followUpDelayMinutes") ?? "").trim();
  const parsed = settingsSchema.safeParse({
    followUpDelayMinutes: raw === "" ? undefined : raw,
  });
  if (!parsed.success)
    return {
      ok: false,
      message: parsed.error.issues[0]?.message,
      followUpDelayMinutes: raw,
    };
  const changed = await saveSettings(parsed.data, admin.name);
  refresh();
  return changed
    ? {
        ok: true,
        message:
          "Saved. New leads will use this delay; leads already waiting keep their time.",
      }
    : { ok: true, message: "Nothing changed." };
}

// ---- Website content (admins only) ----

export type ContentState = {
  ok?: boolean;
  message?: string;
  savedAt?: number;
} | null;

export async function saveContentAction(
  _prev: ContentState,
  formData: FormData,
): Promise<ContentState> {
  const admin = await requireAdmin();
  const key = formData.get("section");
  if (!isSectionKey(key)) return { ok: false, message: "Unknown section." };
  let data: unknown;
  try {
    data = JSON.parse(String(formData.get("content") ?? ""));
  } catch {
    return { ok: false, message: "Invalid content." };
  }
  if (formData.get("intent") === "reset") {
    await resetSection(key);
  } else {
    const result = await saveSection(key, data, admin.name);
    if (!result.ok) return result;
  }
  // Refresh this section on the live website now (other sections stay cached).
  updateTag(contentTag(key));
  refresh();
  return {
    ok: true,
    message:
      formData.get("intent") === "reset"
        ? "Restored the original content. The website shows it now."
        : "Saved. The website shows the change now.",
    savedAt: Date.now(),
  };
}

// ---- Uploaded images (admins only) ----

/** Called by the browser after a file has gone straight to Vercel Blob. The server checks it itself. */
export async function registerUploadAction(
  url: string,
  label: string,
): Promise<MediaResult> {
  const admin = await requireAdmin();
  if (typeof url !== "string" || typeof label !== "string" || url.length > 500)
    return { ok: false, message: "Invalid upload." };
  return registerUpload(url, label, admin.name);
}

export async function deleteUploadAction(
  id: string,
): Promise<{ ok: boolean; message: string }> {
  await requireAdmin();
  if (typeof id !== "string" || !/^[a-f0-9]{24}$/.test(id))
    return { ok: false, message: "Image not found." };
  return deleteMedia(id);
}

// ---- Brochure (admins only) ----

export async function registerBrochureAction(
  url: string,
  filename: string,
  locale: unknown,
): Promise<{ ok: boolean; message: string }> {
  const admin = await requireAdmin();
  if (
    typeof url !== "string" ||
    typeof filename !== "string" ||
    url.length > 500
  )
    return { ok: false, message: "Invalid upload." };
  if (!isLocale(locale)) return { ok: false, message: "Unknown language." };
  const result = await registerBrochure(url, filename, admin.name, locale);
  refresh();
  return result;
}

export async function restoreBrochureAction(
  locale: unknown,
): Promise<{ ok: boolean; message: string }> {
  const admin = await requireAdmin();
  if (!isLocale(locale)) return { ok: false, message: "Unknown language." };
  const result = await restoreDefaultBrochure(admin.name, locale);
  refresh();
  return result;
}
