import "server-only";
import { randomBytes } from "node:crypto";
import type { Types } from "mongoose";
import { isLocale, type Locale } from "@/i18n/config";
import { locationLabel, serviceTitle } from "@/i18n/messages";
import { formatSlot, formatSlotDate, formatSlotTime, slotInstant } from "@/lib/booking";
import type { LeadInput } from "@/lib/validation";
import { connectDb, isDuplicateKeyError } from "../db";
import { initialEmail } from "../email/templates";
import { sendEmail } from "../email/send";
import { appUrl } from "../env";
import { activity, Lead } from "../models/Lead";
import { scheduleFollowUp } from "./followUp";
import { firstNameOf, replyAddress } from "./shared";

export type SubmitResult = { leadId: string; firstName: string; duplicate: boolean };

/** "Sat, 20 Dec 2026 at 2:30 PM" (English, for the dashboard history). */
const slotLabel = (date: string, time: string) => `${formatSlotDate(date)} at ${formatSlotTime(time)}`;

/**
 * Saves a form submission.
 *
 * Duplicates: email and phone each have a unique index, so a person can only ever have one lead.
 * A repeat submission with the same email or the same mobile number (a double click, a second tab,
 * or the form sent again later) is counted on the existing lead and does not send the brochure
 * again. Two submissions racing each other are handled the same way: the second insert hits a
 * unique index and is treated as a repeat. The database decides, so there is no gap between a
 * "check" and a "save" for a second request to slip through.
 */
export async function submitLead(input: LeadInput, locale: Locale = "en"): Promise<SubmitResult> {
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
      preferredDate: input.preferredDate,
      preferredTime: input.preferredTime,
      preferredAt: slotInstant(input.preferredDate, input.preferredTime),
      locale,
      consent: { given: true, at: now },
      replyToken: randomBytes(12).toString("hex"),
      activity: [
        activity(
          "lead_created",
          `Form submitted: ${serviceTitle(input.service)}, preferred ${slotLabel(input.preferredDate, input.preferredTime)}${locale === "ar" ? " (Arabic site)" : ""}`,
          now,
        ),
      ],
    });
    await sendInitialEmail(lead._id);
    return { leadId: lead._id.toString(), firstName: firstNameOf(lead.fullName), duplicate: false };
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
  }

  const match = await Lead.findOne({ $or: [{ email: input.email }, { phone: input.phone }] }, { email: 1, phone: 1 });
  if (!match) throw new Error("Lead disappeared after a duplicate-key error");
  const matchedOn = [match.email === input.email && "email", match.phone === input.phone && "mobile number"]
    .filter(Boolean)
    .join(" and ");

  // The latest request is the one to act on, so the new preferred time replaces the old one.
  const existing = await Lead.findOneAndUpdate(
    { _id: match._id },
    {
      $set: {
        preferredDate: input.preferredDate,
        preferredTime: input.preferredTime,
        preferredAt: slotInstant(input.preferredDate, input.preferredTime),
      },
      $inc: { submissions: 1 },
      $push: {
        activity: activity(
          "duplicate_submission",
          `Form submitted again with the same ${matchedOn}, preferred ${slotLabel(input.preferredDate, input.preferredTime)}`,
          now,
        ),
      },
    },
    { returnDocument: "after" },
  );
  if (!existing) throw new Error("Lead disappeared after a duplicate-key error");

  // If the first brochure email never went out, this is a good moment to try again.
  const initialStatus = existing.emails?.initial?.status;
  if (initialStatus === "failed" || initialStatus === "pending") {
    await sendInitialEmail(existing._id);
  }
  // Greet them with the name already on file, not whatever they typed this time.
  return { leadId: existing._id.toString(), firstName: firstNameOf(existing.fullName), duplicate: true };
}

/**
 * Sends the brochure email at most once.
 *
 * The lead is first "claimed" with one atomic update that only matches while the email is still
 * pending (or failed, for a retry). Of two requests arriving together, only one can win the claim,
 * so only one sends. Resend's idempotency key (one per lead and email type) adds a second guard:
 * if a send succeeded but the result was never saved, retrying returns the first result instead
 * of sending a second copy.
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
    { returnDocument: "after" },
  );
  if (!claimed) return false; // already sent, or another request is sending it

  const locale = isLocale(claimed.locale) ? claimed.locale : "en";
  const email = initialEmail({
    locale,
    appUrl: appUrl(),
    firstName: firstNameOf(claimed.fullName),
    serviceLabel: serviceTitle(claimed.service, locale),
    locationLabel: locationLabel(claimed.location, locale),
    preferred: formatSlot(claimed.preferredDate, claimed.preferredTime, locale),
  });

  try {
    const { id } = await sendEmail({
      to: claimed.email,
      ...email,
      replyTo: replyAddress(claimed.replyToken),
      idempotencyKey: `lead-${claimed._id}-initial`,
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
    // The follow-up clock starts when the brochure email has actually gone out.
    await scheduleFollowUp(claimed._id, sentAt);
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
