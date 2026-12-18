import "server-only";
import { isLocale } from "@/i18n/config";
import { connectDb } from "../db";
import { sendEmail } from "../email/send";
import { fetchReplyText } from "../email/replyText";
import { thankYouEmail } from "../email/templates";
import { appUrl } from "../env";
import { activity, Lead } from "../models/Lead";
import { cancelFollowUp } from "./followUp";
import { bareAddress, firstNameOf, REPLY_PREFIX, replyAddress } from "./shared";

export type InboundEmail = {
  providerId: string;
  from: string;
  to: string[];
  subject: string;
  receivedAt: Date;
};

export type ReplyOutcome = "recorded" | "repeat_reply" | "unmatched";

/**
 * Matches an inbound email to its lead by the token in the Reply-To address we gave that lead
 * (reply-<token>@...). The token is random and only appears in emails sent to that person.
 * The sender's address is deliberately not used: a From address can be forged, so anyone who
 * knew a lead's email could otherwise send a fake "reply" that cancels the follow-up and
 * triggers a thank-you email to them.
 */
async function findLeadFor(email: InboundEmail) {
  const tokenPattern = new RegExp(`^${REPLY_PREFIX}([a-f0-9]{24})@`, "i");
  for (const address of email.to.map(bareAddress)) {
    const token = address.match(tokenPattern)?.[1];
    if (token) {
      const lead = await Lead.findOne({ replyToken: token.toLowerCase() });
      if (lead) return lead;
    }
  }
  return null;
}

/**
 * Handles a reply: records it, cancels the pending follow-up and sends the thank-you email.
 *
 * The reply is written with a condition (only if no reply is recorded yet) before the follow-up
 * is cancelled. From that moment the follow-up can no longer be claimed, because its claim also
 * requires "no reply recorded". If the follow-up was already claimed a moment earlier, it is
 * left to finish and the history shows both events in order.
 */
export async function handleReply(email: InboundEmail): Promise<ReplyOutcome> {
  await connectDb();
  const lead = await findLeadFor(email);
  if (!lead) {
    console.warn(`[replies] No lead matches an inbound email (${email.providerId})`);
    return "unmatched";
  }

  // What they wrote. Never blocks the reply itself: without the text it is still recorded.
  const { text, error: textError } = await fetchReplyText(email.providerId);
  if (textError) console.warn(`[replies] Reply text unavailable (${email.providerId}): ${textError}`);
  const message = {
    receivedAt: email.receivedAt,
    from: bareAddress(email.from),
    subject: email.subject.slice(0, 300),
    text,
    providerId: email.providerId,
  };
  const quote = (text ?? email.subject).replace(/\s+/g, " ").slice(0, 120);
  const keepLatest = { $each: [message], $slice: -20 };

  const first = await Lead.findOneAndUpdate(
    { _id: lead._id, "reply.receivedAt": null },
    {
      $set: {
        reply: {
          receivedAt: email.receivedAt,
          from: bareAddress(email.from),
          subject: email.subject.slice(0, 300),
          providerId: email.providerId,
        },
      },
      $inc: { replies: 1 },
      $push: { replyMessages: keepLatest, activity: activity("reply_received", `Reply received: "${quote}"`, email.receivedAt) },
    },
    { returnDocument: "after" },
  );

  if (!first) {
    // Not the first reply: note it, but do not send another thank-you.
    await Lead.updateOne(
      { _id: lead._id },
      {
        $inc: { replies: 1 },
        $push: { replyMessages: keepLatest, activity: activity("reply_received", `Another reply: "${quote}"`, email.receivedAt) },
      },
    );
    return "repeat_reply";
  }

  const cancelled = await cancelFollowUp(first._id, "Reply arrived before the follow-up was due");
  if (!cancelled && first.followUp?.status === "sending") {
    await Lead.updateOne(
      { _id: first._id },
      { $push: { activity: activity("follow_up_cancelled", "Reply arrived while the follow-up was already being sent") } },
    );
  }

  await sendThankYou(first._id.toString());
  return "recorded";
}

/** Sends the thank-you email once per lead, with the same claim pattern as the other emails. */
export async function sendThankYou(leadId: string): Promise<boolean> {
  await connectDb();
  const claimed = await Lead.findOneAndUpdate(
    {
      _id: leadId,
      "reply.receivedAt": { $ne: null },
      $or: [
        { "emails.thankYou.status": null },
        { "emails.thankYou.status": "pending" },
        { "emails.thankYou.status": "failed", "emails.thankYou.attempts": { $lt: 3 } },
      ],
    },
    {
      $set: { "emails.thankYou.status": "sending", "emails.thankYou.lastAttemptAt": new Date() },
      $inc: { "emails.thankYou.attempts": 1 },
    },
    { returnDocument: "after" },
  );
  if (!claimed) return false;

  const email = thankYouEmail({
    locale: isLocale(claimed.locale) ? claimed.locale : "en",
    appUrl: appUrl(),
    firstName: firstNameOf(claimed.fullName),
  });
  try {
    const { id } = await sendEmail({
      to: claimed.email,
      ...email,
      replyTo: replyAddress(claimed.replyToken),
      idempotencyKey: `lead-${claimed._id}-thank-you`,
      tags: [{ name: "type", value: "thank_you" }],
    });
    await Lead.updateOne(
      { _id: claimed._id },
      {
        $set: {
          "emails.thankYou.status": "sent",
          "emails.thankYou.sentAt": new Date(),
          "emails.thankYou.providerId": id,
          "emails.thankYou.lastError": null,
        },
        $push: { activity: activity("thank_you_sent", "Thank-you email sent") },
      },
    );
    return true;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await Lead.updateOne(
      { _id: claimed._id },
      {
        $set: { "emails.thankYou.status": "failed", "emails.thankYou.lastError": message.slice(0, 500) },
        $push: { activity: activity("thank_you_failed", message.slice(0, 200)) },
      },
    );
    console.error(`[replies] Thank-you email failed for lead ${claimed._id}: ${message}`);
    return false;
  }
}
