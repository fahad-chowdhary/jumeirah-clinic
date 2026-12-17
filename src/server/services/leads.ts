import "server-only";
import { randomBytes } from "node:crypto";
import type { Types } from "mongoose";
import { LOCATION_OPTIONS, SERVICE_OPTIONS } from "@/data/content";
import type { LeadInput } from "@/lib/validation";
import { connectDb, isDuplicateKeyError } from "../db";
import { initialEmail } from "../email/templates";
import { sendEmail } from "../email/send";
import { appUrl, env } from "../env";
import { activity, Lead } from "../models/Lead";

export type SubmitResult = { leadId: string; duplicate: boolean };

const labelOf = (options: readonly { value: string; label: string }[], value: string) =>
  options.find((o) => o.value === value)?.label ?? value;

/** Reply-To address that identifies the lead, e.g. reply-3f9a…@xxxx.resend.app. */
export function replyAddress(replyToken: string): string | undefined {
  const domain = env().INBOUND_DOMAIN;
  return domain ? `reply-${replyToken}@${domain}` : undefined;
}

/**
 * Saves a form submission.
 *
 * Duplicates: the unique index on email means a person can only ever have one lead. A repeat
 * submission (a double click, or the form sent again later) is counted on the existing lead and
 * does not send the brochure again. Two submissions racing each other are handled the same way:
 * the second insert hits the unique index and is treated as a repeat.
 */
export async function submitLead(input: LeadInput): Promise<SubmitResult> {
  await connectDb();
  const now = new Date();

  try {
    const lead = await Lead.create({
      fullName: input.fullName,
      email: input.email,
      phone: input.phone,
      service: input.service,
      location: input.location,
      message: input.message,
      consent: { given: true, at: now },
      replyToken: randomBytes(12).toString("hex"),
      activity: [activity("lead_created", `Form submitted: ${labelOf(SERVICE_OPTIONS, input.service)}`, now)],
    });
    await sendInitialEmail(lead._id);
    return { leadId: lead._id.toString(), duplicate: false };
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
  }

  const existing = await Lead.findOneAndUpdate(
    { email: input.email },
    {
      $inc: { submissions: 1 },
      $push: { activity: activity("duplicate_submission", "Form submitted again with the same email", now) },
    },
    { new: true },
  );
  if (!existing) throw new Error("Lead disappeared after a duplicate-key error");

  // If the first brochure email never went out, this is a good moment to try again.
  const initialStatus = existing.emails?.initial?.status;
  if (initialStatus === "failed" || initialStatus === "pending") {
    await sendInitialEmail(existing._id);
  }
  return { leadId: existing._id.toString(), duplicate: true };
}

/**
 * Sends the brochure email at most once.
 *
 * The lead is first "claimed" with one atomic update that only matches while the email is still
 * pending (or failed, for a retry). Of two requests arriving together, only one can win the claim,
 * so only one sends. Resend's idempotency key adds a second guard if a request is repeated.
 *
 * Returns true when the email was sent by this call.
 */
export async function sendInitialEmail(leadId: Types.ObjectId | string): Promise<boolean> {
  await connectDb();
  const claimed = await Lead.findOneAndUpdate(
    { _id: leadId, "emails.initial.status": { $in: ["pending", "failed"] } },
    {
      $set: { "emails.initial.status": "sending", "emails.initial.lastAttemptAt": new Date() },
      $inc: { "emails.initial.attempts": 1 },
    },
    { new: true },
  );
  if (!claimed) return false; // already sent, or another request is sending it

  const firstName = claimed.fullName.split(" ")[0];
  const email = initialEmail({
    appUrl: appUrl(),
    firstName,
    serviceLabel: labelOf(SERVICE_OPTIONS, claimed.service),
    locationLabel: labelOf(LOCATION_OPTIONS, claimed.location),
  });

  try {
    const { id } = await sendEmail({
      to: claimed.email,
      ...email,
      replyTo: replyAddress(claimed.replyToken),
      idempotencyKey: `lead-${claimed._id}-initial-${claimed.emails?.initial?.attempts ?? 1}`,
      tags: [{ name: "type", value: "initial" }],
    });
    const sentAt = new Date();
    await Lead.updateOne(
      { _id: claimed._id },
      {
        $set: {
          "emails.initial.status": "sent",
          "emails.initial.sentAt": sentAt,
          "emails.initial.providerId": id,
          "emails.initial.lastError": null,
        },
        $push: { activity: activity("initial_email_sent", "Brochure email sent", sentAt) },
      },
    );
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await Lead.updateOne(
      { _id: claimed._id },
      {
        $set: { "emails.initial.status": "failed", "emails.initial.lastError": message.slice(0, 500) },
        $push: { activity: activity("initial_email_failed", message.slice(0, 200)) },
      },
    );
    console.error(`[leads] Brochure email failed for lead ${claimed._id}: ${message}`);
    return false;
  }
}
