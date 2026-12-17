import "server-only";

/**
 * Email templates as plain HTML with inline styles and tables, the format email apps render
 * most reliably. Every value that came from the visitor is escaped before it goes into HTML.
 */

const SAND = "#8f6f56";
const BLUE = "#4a7396";
const CREAM = "#f8f4eb";

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

type LayoutOptions = { appUrl: string; preheader: string; body: string; footerNote?: string };

function layout({
  appUrl,
  preheader,
  body,
  footerNote = "You are receiving this because you requested an appointment on our website.",
}: LayoutOptions): string {
  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Jumeirah American Clinic</title></head>
<body style="margin:0;padding:0;background:${CREAM};font-family:Helvetica,Arial,sans-serif;color:#1a1a1a;">
<span style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${CREAM};padding:32px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;">
<tr><td style="padding:28px 32px 8px;">
<img src="${appUrl}/email/logo-dark.png" width="220" height="47" alt="Jumeirah American Clinic" style="display:block;border:0;width:220px;height:auto;">
</td></tr>
<tr><td style="padding:16px 32px 32px;font-size:16px;line-height:1.6;">${body}</td></tr>
<tr><td style="background:${BLUE};padding:20px 32px;color:#ffffff;font-size:13px;line-height:1.6;">
Jumeirah American Clinic · Dubai, UAE · Call <a href="tel:800522823" style="color:#ffffff;white-space:nowrap;">800-522823</a><br>
${footerNote}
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
  appUrl: string;
  firstName: string;
  serviceLabel: string;
  locationLabel: string;
};

/** Sent straight after the form is submitted: brochure link and a clear call to action. */
export function initialEmail({ appUrl, firstName, serviceLabel, locationLabel }: InitialEmailData) {
  const brochureUrl = `${appUrl}/brochure.pdf`;
  const consultationUrl = `${appUrl}/coming-soon?page=consultation`;
  const name = escapeHtml(firstName);
  const subject = "Your Jumeirah American Clinic brochure";

  const html = layout({
    appUrl,
    preheader: "Thank you for your request. Here is our brochure and how to book your consultation.",
    body: `
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;font-weight:bold;">Thank you, ${name}.</h1>
<p style="margin:0 0 16px;">We have received your request for <strong>${escapeHtml(serviceLabel)}</strong>
at <strong>${escapeHtml(locationLabel)}</strong>. A member of our care team will be in touch shortly.</p>
<p style="margin:0 0 8px;">In the meantime, here is our clinic brochure:</p>
<p style="margin:0;"><a href="${brochureUrl}" style="color:${BLUE};font-weight:bold;">Download the JAC brochure (PDF)</a></p>
${button(consultationUrl, "Book a Consultation →")}
<p style="margin:0;color:#555555;">Have a question? <strong>Just reply to this email</strong> and our team will get back to you.</p>`,
  });

  const text = [
    `Thank you, ${firstName}.`,
    "",
    `We have received your request for ${serviceLabel} at ${locationLabel}. A member of our care team will be in touch shortly.`,
    "",
    `Download our brochure: ${brochureUrl}`,
    `Book a consultation: ${consultationUrl}`,
    "",
    "Have a question? Just reply to this email.",
    "",
    "Jumeirah American Clinic, Dubai, UAE. Call 800-522823.",
  ].join("\n");

  return { subject, html, text };
}

export type FollowUpEmailData = { appUrl: string; firstName: string; serviceLabel: string };

/** Sent 30 minutes after the brochure email if the person has not replied. */
export function followUpEmail({ appUrl, firstName, serviceLabel }: FollowUpEmailData) {
  const consultationUrl = `${appUrl}/coming-soon?page=consultation`;
  const name = escapeHtml(firstName);
  const subject = "Can we help you book your visit?";

  const html = layout({
    appUrl,
    preheader: "Our care team is ready to help you choose a time that suits you.",
    body: `
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;font-weight:bold;">Hi ${name}, can we help?</h1>
<p style="margin:0 0 16px;">We sent you our brochure a little earlier about <strong>${escapeHtml(serviceLabel)}</strong>.
If you have any questions, or would like us to suggest a time for your consultation, we would be happy to help.</p>
${button(consultationUrl, "Book a Consultation →")}
<p style="margin:0;color:#555555;"><strong>Simply reply to this email</strong> with a good time to reach you, or call us on
<a href="tel:800522823" style="color:${BLUE};white-space:nowrap;">800-522823</a>.</p>`,
  });

  const text = [
    `Hi ${firstName}, can we help?`,
    "",
    `We sent you our brochure a little earlier about ${serviceLabel}. If you have any questions, or would like us to suggest a time for your consultation, we would be happy to help.`,
    "",
    `Book a consultation: ${consultationUrl}`,
    "",
    "Simply reply to this email with a good time to reach you, or call us on 800-522823.",
    "",
    "Jumeirah American Clinic, Dubai, UAE.",
  ].join("\n");

  return { subject, html, text };
}

export type ThankYouEmailData = { appUrl: string; firstName: string };

/** Sent once, when the first reply from the person arrives. */
export function thankYouEmail({ appUrl, firstName }: ThankYouEmailData) {
  const name = escapeHtml(firstName);
  const subject = "Thank you for your reply";

  const html = layout({
    appUrl,
    preheader: "We have your message. A member of our care team will be in touch shortly.",
    body: `
<h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;font-weight:bold;">Thank you, ${name}.</h1>
<p style="margin:0 0 16px;">We have received your reply and passed it to our care team. A coordinator will get back to you
within one working day to help with your appointment.</p>
<p style="margin:0;color:#555555;">If your question is urgent, please call us on
<a href="tel:800522823" style="color:${BLUE};white-space:nowrap;">800-522823</a>.</p>`,
  });

  const text = [
    `Thank you, ${firstName}.`,
    "",
    "We have received your reply and passed it to our care team. A coordinator will get back to you within one working day to help with your appointment.",
    "",
    "If your question is urgent, please call us on 800-522823.",
    "",
    "Jumeirah American Clinic, Dubai, UAE.",
  ].join("\n");

  return { subject, html, text };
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
