import "server-only";
import type { Types } from "mongoose";
import { isLocale } from "@/i18n/config";
import { serviceTitle } from "@/i18n/messages";
import { connectDb } from "../db";
import { sendEmail } from "../email/send";
import { followUpEmail } from "../email/templates";
import { appUrl } from "../env";
import { activity, Lead } from "../models/Lead";
import { getSettings } from "../settings";
import { cancelScheduledMessage, scheduleFollowUpMessage } from "../qstash";
import { firstNameOf, replyAddress } from "./shared";

export const MAX_FOLLOW_UP_ATTEMPTS = 3;

/**
 * Plans the follow-up once the brochure email has gone out.
 *
 * The plan is written to the lead first (status "pending" with dueAt), then handed to QStash.
 * If QStash cannot be reached, the plan is still in the database and the sweep job sends the
 * follow-up when it is due, so a scheduling failure never loses a follow-up.
 */
export async function scheduleFollowUp(leadId: Types.ObjectId | string, sentAt: Date): Promise<void> {
  await connectDb();
  // Read when the brochure is sent: a later change in Settings applies to new leads only, so a
  // lead that is already waiting keeps the time it was given.
  const { followUpDelayMinutes } = await getSettings();
  const dueAt = new Date(sentAt.getTime() + followUpDelayMinutes * 60_000);

  // Only plan it once, and never after a reply has already arrived.
  const planned = await Lead.findOneAndUpdate(
    { _id: leadId, "followUp.status": "not_scheduled", "reply.receivedAt": null },
    { $set: { "followUp.status": "pending", "followUp.dueAt": dueAt } },
    { returnDocument: "after" },
  );
  if (!planned) return;

  try {
    const messageId = await scheduleFollowUpMessage(planned._id.toString(), dueAt);
    await Lead.updateOne(
      { _id: planned._id },
      {
        $set: { "followUp.scheduleId": messageId },
        $push: { activity: activity("follow_up_scheduled", `Follow-up due in ${followUpDelayMinutes} minutes unless the lead replies`) },
      },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await Lead.updateOne(
      { _id: planned._id },
      {
        $push: {
          activity: activity(
            "follow_up_schedule_failed",
            `QStash unavailable (${message.slice(0, 120)}); the sweep job will send it when due`,
          ),
        },
      },
    );
    console.error(`[follow-up] Could not schedule with QStash for lead ${planned._id}: ${message}`);
  }
}

export type FollowUpOutcome = "sent" | "not_due" | "skipped" | "failed";

/**
 * Sends the follow-up if, and only if, it is still wanted.
 *
 * One atomic update claims it: it matches only while the follow-up is pending (or failed with
 * attempts left), is due, and no reply has been recorded. A reply cancels the follow-up with an
 * update that also only matches "pending", so whichever runs first wins and the other does
 * nothing. That is what makes "reply just before the deadline" safe.
 */
export async function sendFollowUp(leadId: Types.ObjectId | string, now = new Date()): Promise<FollowUpOutcome> {
  await connectDb();
  const claimed = await Lead.findOneAndUpdate(
    {
      _id: leadId,
      "reply.receivedAt": null,
      "followUp.dueAt": { $lte: new Date(now.getTime() + 5_000) }, // a few seconds of clock drift between QStash and us
      $or: [
        { "followUp.status": "pending" },
        { "followUp.status": "failed", "followUp.attempts": { $lt: MAX_FOLLOW_UP_ATTEMPTS } },
      ],
    },
    {
      $set: { "followUp.status": "sending", "followUp.lastAttemptAt": now },
      $inc: { "followUp.attempts": 1 },
    },
    { returnDocument: "after" },
  );

  if (!claimed) {
    const lead = await Lead.findById(leadId, { followUp: 1 }).lean();
    if (lead?.followUp?.status === "pending") return "not_due";
    return "skipped"; // cancelled by a reply, already sent, or out of attempts
  }

  const locale = isLocale(claimed.locale) ? claimed.locale : "en";
  const email = followUpEmail({
    locale,
    appUrl: appUrl(),
    firstName: firstNameOf(claimed.fullName),
    serviceLabel: serviceTitle(claimed.service, locale),
  });

  try {
    const { id } = await sendEmail({
      to: claimed.email,
      ...email,
      replyTo: replyAddress(claimed.replyToken),
      idempotencyKey: `lead-${claimed._id}-follow-up`,
      tags: [{ name: "type", value: "follow_up" }],
    });
    await Lead.updateOne(
      { _id: claimed._id },
      {
        $set: {
          "followUp.status": "sent",
          "followUp.sentAt": new Date(),
          "followUp.providerId": id,
          "followUp.lastError": null,
        },
        $push: { activity: activity("follow_up_sent", "Follow-up email sent (no reply within the waiting time)") },
      },
    );
    return "sent";
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const attempt = claimed.followUp?.attempts ?? 1;
    await Lead.updateOne(
      { _id: claimed._id },
      {
        $set: { "followUp.status": "failed", "followUp.lastError": message.slice(0, 500) },
        $push: {
          activity: activity("follow_up_failed", `Attempt ${attempt} of ${MAX_FOLLOW_UP_ATTEMPTS}: ${message.slice(0, 160)}`),
        },
      },
    );
    console.error(`[follow-up] Send failed for lead ${claimed._id}: ${message}`);
    return "failed";
  }
}

/**
 * Cancels a pending follow-up because a reply arrived. Matches only "pending" or "failed", so a
 * follow-up that is already being sent is left alone. Returns true when it was cancelled.
 */
export async function cancelFollowUp(leadId: Types.ObjectId | string, reason: string): Promise<boolean> {
  const lead = await Lead.findOneAndUpdate(
    { _id: leadId, "followUp.status": { $in: ["not_scheduled", "pending", "failed"] } },
    {
      $set: { "followUp.status": "cancelled" },
      $push: { activity: activity("follow_up_cancelled", reason) },
    },
    { returnDocument: "before" },
  );
  if (!lead) return false;

  const messageId = lead.followUp?.scheduleId;
  if (messageId) {
    // Tidy up the QStash message. If this fails the message still fires, finds the follow-up
    // cancelled and does nothing.
    await cancelScheduledMessage(messageId).catch((error) =>
      console.warn(`[follow-up] Could not delete QStash message ${messageId}:`, error instanceof Error ? error.message : error),
    );
  }
  return true;
}
