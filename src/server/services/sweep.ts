import "server-only";
import { connectDb } from "../db";
import { activity, Lead } from "../models/Lead";
import { MAX_FOLLOW_UP_ATTEMPTS, sendFollowUp } from "./followUp";
import { sendInitialEmail } from "./leads";
import { sendThankYou } from "./replies";

const MINUTE = 60_000;
const BATCH = 20;

export type SweepReport = {
  interrupted: number;
  initialRetried: number;
  followUpsSent: number;
  followUpsFailed: number;
  thankYouRetried: number;
};

/**
 * The safety net, run every few minutes by a QStash schedule. It works only from what is stored
 * in MongoDB, so anything missed (QStash down when scheduling, a callback lost, a server restart
 * mid-send) is picked up on the next run.
 *
 * 1. Emails stuck in "sending" for 10+ minutes were interrupted (the server stopped mid-send).
 *    They are marked failed so they can be retried. A retry reuses the same Resend
 *    idempotency key, so if the first attempt had actually gone out, no second copy is sent.
 * 2. Brochure emails that failed (or were never attempted) are retried with a 5-minute gap.
 * 3. Follow-ups that are overdue by 2+ minutes (QStash should have fired already) are sent.
 *    Failed follow-ups with attempts left are retried.
 * 4. Thank-you emails that failed are retried.
 */
export async function runSweep(now = new Date()): Promise<SweepReport> {
  await connectDb();
  const report: SweepReport = { interrupted: 0, initialRetried: 0, followUpsSent: 0, followUpsFailed: 0, thankYouRetried: 0 };
  const stuckBefore = new Date(now.getTime() - 10 * MINUTE);
  const retryBefore = new Date(now.getTime() - 5 * MINUTE);

  // 1. Interrupted sends.
  for (const [path, label] of [
    ["emails.initial", "Brochure email"],
    ["followUp", "Follow-up email"],
    ["emails.thankYou", "Thank-you email"],
  ] as const) {
    const result = await Lead.updateMany(
      { [`${path}.status`]: "sending", [`${path}.lastAttemptAt`]: { $lt: stuckBefore } },
      {
        $set: { [`${path}.status`]: "failed", [`${path}.lastError`]: "Interrupted while sending" },
        $push: { activity: activity("email_interrupted", `${label} was interrupted while sending; it will be retried`, now) },
      },
    );
    report.interrupted += result.modifiedCount;
  }

  // 2. Brochure emails.
  const initial = await Lead.find(
    {
      $or: [
        { "emails.initial.status": "pending", createdAt: { $lt: new Date(now.getTime() - 2 * MINUTE) } },
        {
          "emails.initial.status": "failed",
          "emails.initial.attempts": { $lt: 3 },
          "emails.initial.lastAttemptAt": { $lt: retryBefore },
        },
      ],
    },
    { _id: 1 },
  )
    .limit(BATCH)
    .lean()
    .then((rows) => rows.map((row) => String(row._id)));
  for (const id of initial) if (await sendInitialEmail(id)) report.initialRetried++;

  // 3. Follow-ups.
  const followUps = await Lead.find(
    {
      "reply.receivedAt": null,
      $or: [
        { "followUp.status": "pending", "followUp.dueAt": { $lte: new Date(now.getTime() - 2 * MINUTE) } },
        {
          "followUp.status": "failed",
          "followUp.attempts": { $lt: MAX_FOLLOW_UP_ATTEMPTS },
          "followUp.lastAttemptAt": { $lt: retryBefore },
        },
      ],
    },
    { _id: 1 },
  )
    .limit(BATCH)
    .lean()
    .then((rows) => rows.map((row) => String(row._id)));
  for (const id of followUps) {
    const outcome = await sendFollowUp(id, now);
    if (outcome === "sent") report.followUpsSent++;
    if (outcome === "failed") report.followUpsFailed++;
  }

  // 4. Thank-you emails.
  const thankYous = await Lead.find(
    {
      "emails.thankYou.status": "failed",
      "emails.thankYou.attempts": { $lt: 3 },
      "emails.thankYou.lastAttemptAt": { $lt: retryBefore },
    },
    { _id: 1 },
  )
    .limit(BATCH)
    .lean()
    .then((rows) => rows.map((row) => String(row._id)));
  for (const id of thankYous) if (await sendThankYou(id)) report.thankYouRetried++;

  return report;
}
