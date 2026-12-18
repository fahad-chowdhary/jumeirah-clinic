import "server-only";
import { brochureHref, dirOf, type Locale, localePath } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/messages";

/**
 * Email templates as plain HTML with inline styles and tables, the format email apps render
 * most reliably. Every value that came from the visitor is escaped before it goes into HTML.
 *
 * The three emails to people who booked (brochure, follow-up, thank-you) are written in the
 * language of the site they used: their text is in src/messages/<locale>.json under "emails".
 * Arabic emails are laid out right to left. Staff emails (password reset, invite) are in English.
 */

const SAND = "#8f6f56";
const BLUE = "#4a7396";
const CREAM = "#f8f4eb";

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type LayoutOptions = { appUrl: string; preheader: string; body: string; footerNote?: string; locale?: Locale };

const PHONE_LINK = `<a href="tel:800522823" dir="ltr" style="color:${BLUE};white-space:nowrap;">800-522823</a>`;

/**
 * Dictionary text as HTML: escaped, with {strong}…{/strong} made bold and {name}-style placeholders
 * filled with the given values. Values are HTML: escape anything that came from a visitor first.
 */
function rich(template: string, values: Record<string, string> = {}): string {
  return format(escapeHtml(template).replaceAll("{strong}", "<strong>").replaceAll("{/strong}", "</strong>"), values);
}

function layout({ appUrl, preheader, body, footerNote, locale = "en" }: LayoutOptions): string {
  const t = getMessages(locale).emails;
  const rtl = dirOf(locale) === "rtl";
  // Arabic: a font every email app has with good Arabic letters, and text aligned to the right.
  const font = rtl ? "Tahoma,'Segoe UI',Arial,sans-serif" : "Helvetica,Arial,sans-serif";
  const align = rtl ? "right" : "left";
  return `<!DOCTYPE html>
<html lang="${locale}" dir="${dirOf(locale)}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Jumeirah American Clinic</title></head>
<body style="margin:0;padding:0;background:${CREAM};font-family:${font};color:#1a1a1a;" dir="${dirOf(locale)}">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" dir="${dirOf(locale)}" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;text-align:${align};">
<tr><td style="padding:28px 32px 8px;">
<img src="${appUrl}/email/logo-dark.png" width="220" height="47" alt="Jumeirah American Clinic" style="display:block;border:0;width:220px;height:auto;">
</td></tr>
<tr><td style="padding:16px 32px 32px;font-size:16px;line-height:${rtl ? "1.8" : "1.6"};">${body}</td></tr>
<tr><td style="background:${BLUE};padding:20px 32px;color:#ffffff;font-size:13px;line-height:1.6;">
${escapeHtml(t.footer)} <a href="tel:800522823" dir="ltr" style="color:#ffffff;white-space:nowrap;">800-522823</a><br>
${footerNote ?? escapeHtml(t.footerNote)}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0;"><tr>
<td style="background:${SAND};border-radius:999px;">
<a href="${href}" style="display:inline-block;padding:14px 28px;color:#ffffff;font-weight:bold;font-size:16px;text-decoration:none;">${label}</a>
</td></tr></table>`;
}

export type InitialEmailData = {
  locale: Locale;
  appUrl: string;
  firstName: string;
  serviceLabel: string;
  locationLabel: string;
  /** Preferred appointment, already formatted in the lead's language, e.g. "Sat, 20 Dec 2026, 2:30 PM". */
  preferred?: string;
};

const heading = (text: string) => `<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;font-weight:bold;">${text}</h1>`;
const consultationUrl = (appUrl: string, locale: Locale) => `${appUrl}${localePath(locale, "/coming-soon?page=consultation")}`;

/** Sent straight after the form is submitted: brochure link and a clear call to action. */
export function initialEmail({ locale, appUrl, firstName, serviceLabel, locationLabel, preferred }: InitialEmailData) {
  const all = getMessages(locale).emails;
  const t = all.initial;
  const brochureUrl = `${appUrl}${brochureHref(locale)}`;
  const bookUrl = consultationUrl(appUrl, locale);
  const name = escapeHtml(firstName);

  const html = layout({
    locale,
    appUrl,
    preheader: t.preheader,
    body: `
${heading(rich(t.heading, { name }))}
<p style="margin:0 0 16px;">${rich(t.received, {
      service: `<strong>${escapeHtml(serviceLabel)}</strong>`,
      location: `<strong>${escapeHtml(locationLabel)}</strong>`,
    })}</p>
${preferred ? `<p style="margin:0 0 16px;">${rich(t.preferred, { when: `<span style="white-space:nowrap;">${escapeHtml(preferred)}</span>` })}</p>` : ""}
<p style="margin:0 0 8px;">${rich(t.brochureIntro)}</p>
<p style="margin:0;"><a href="${brochureUrl}" style="color:${BLUE};font-weight:bold;">${rich(t.brochureLink)}</a></p>
${button(bookUrl, rich(all.bookButton))}
<p style="margin:0;color:#555555;">${rich(t.question)}</p>`,
  });

  const text = [
    format(t.heading, { name: firstName }),
    "",
    format(t.received, { service: serviceLabel, location: locationLabel }),
    "",
    ...(preferred ? [format(t.textPreferred, { when: preferred }), ""] : []),
    `${t.textBrochure} ${brochureUrl}`,
    `${t.textBook} ${bookUrl}`,
    "",
    t.textQuestion,
    "",
    t.textFooter,
  ].join("\n");

  return { subject: t.subject, html, text };
}

export type FollowUpEmailData = { locale: Locale; appUrl: string; firstName: string; serviceLabel: string };

/** Sent after the follow-up delay (Settings) if the person has not replied. */
export function followUpEmail({ locale, appUrl, firstName, serviceLabel }: FollowUpEmailData) {
  const all = getMessages(locale).emails;
  const t = all.followUp;
  const bookUrl = consultationUrl(appUrl, locale);

  const html = layout({
    locale,
    appUrl,
    preheader: t.preheader,
    body: `
${heading(rich(t.heading, { name: escapeHtml(firstName) }))}
<p style="margin:0 0 16px;">${rich(t.body, { service: `<strong>${escapeHtml(serviceLabel)}</strong>` })}</p>
${button(bookUrl, rich(all.bookButton))}
<p style="margin:0;color:#555555;">${rich(t.reply, { phone: PHONE_LINK })}</p>`,
  });

  const text = [
    format(t.heading, { name: firstName }),
    "",
    format(t.body, { service: serviceLabel }),
    "",
    `${t.textBook} ${bookUrl}`,
    "",
    t.textReply,
    "",
    t.textFooter,
  ].join("\n");

  return { subject: t.subject, html, text };
}

export type ThankYouEmailData = { locale: Locale; appUrl: string; firstName: string };

/** Sent once, when the first reply from the person arrives. */
export function thankYouEmail({ locale, appUrl, firstName }: ThankYouEmailData) {
  const t = getMessages(locale).emails.thankYou;

  const html = layout({
    locale,
    appUrl,
    preheader: t.preheader,
    body: `
${heading(rich(t.heading, { name: escapeHtml(firstName) }))}
<p style="margin:0 0 16px;">${rich(t.body)}</p>
<p style="margin:0;color:#555555;">${rich(t.urgent, { phone: PHONE_LINK })}</p>`,
  });

  const text = [format(t.heading, { name: firstName }), "", t.body, "", t.textUrgent, "", t.textFooter].join("\n");

  return { subject: t.subject, html, text };
}

export type PasswordResetEmailData = { appUrl: string; name: string; resetUrl: string; minutes: number };

/** Staff password reset. The link works once and expires after `minutes`. */
export function passwordResetEmail({ appUrl, name, resetUrl, minutes }: PasswordResetEmailData) {
  const subject = "Reset your JAC dashboard password";
  const html = layout({
    appUrl,
    preheader: `Use this link within ${minutes} minutes to choose a new password.`,
    footerNote: "You are receiving this because a password reset was requested for your JAC dashboard account.",
    body: `
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;font-weight:bold;">Reset your password</h1>
<p style="margin:0 0 16px;">Hi ${escapeHtml(name)}, we received a request to reset the password for your lead dashboard account.</p>
${button(resetUrl, "Choose a new password")}
<p style="margin:0 0 12px;color:#555555;">This link works once and expires in <strong>${minutes} minutes</strong>.</p>
<p style="margin:0;color:#555555;">If you did not ask for this, you can ignore this email. Your password stays the same.</p>`,
  });
  const text = [
    "Reset your password",
    "",
    `Hi ${name}, we received a request to reset the password for your lead dashboard account.`,
    "",
    `Choose a new password: ${resetUrl}`,
    "",
    `This link works once and expires in ${minutes} minutes. If you did not ask for this, ignore this email.`,
  ].join("\n");
  return { subject, html, text };
}

export type InviteEmailData = { appUrl: string; name: string; invitedBy: string; setupUrl: string; hours: number };

/** Team invite: the new member opens the link and chooses their own password. */
export function inviteEmail({ appUrl, name, invitedBy, setupUrl, hours }: InviteEmailData) {
  const subject = "You've been invited to the JAC lead dashboard";
  const html = layout({
    appUrl,
    preheader: `${invitedBy} invited you. Set your password within ${hours} hours.`,
    footerNote: "You are receiving this because a JAC dashboard admin invited this email address.",
    body: `
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;font-weight:bold;">Welcome, ${escapeHtml(name)}</h1>
<p style="margin:0 0 16px;">${escapeHtml(invitedBy)} has invited you to the Jumeirah American Clinic lead dashboard,
where the care team follows up on appointment requests.</p>
${button(setupUrl, "Set your password")}
<p style="margin:0;color:#555555;">This link works once and expires in <strong>${hours} hours</strong>. If you were not expecting it, you can ignore this email.</p>`,
  });
  const text = [
    `Welcome, ${name}`,
    "",
    `${invitedBy} has invited you to the Jumeirah American Clinic lead dashboard.`,
    "",
    `Set your password: ${setupUrl}`,
    "",
    `This link works once and expires in ${hours} hours.`,
  ].join("\n");
  return { subject, html, text };
}
