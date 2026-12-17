import "server-only";
import { type InferSchemaType, model, models, type Model, Schema } from "mongoose";

/** Delivery state of one email. "sending" is a claim: only the request that set it may send. */
const emailStateSchema = new Schema(
  {
    status: { type: String, enum: ["pending", "sending", "sent", "failed"], default: "pending" },
    attempts: { type: Number, default: 0 },
    lastAttemptAt: Date,
    sentAt: Date,
    providerId: String, // Resend email id
    lastError: String,
  },
  { _id: false },
);

/** One entry in the lead's history, shown as the timeline in the admin dashboard. */
const activitySchema = new Schema(
  {
    type: { type: String, required: true },
    at: { type: Date, required: true },
    detail: String,
  },
  { _id: false },
);

const leadSchema = new Schema(
  {
    fullName: { type: String, required: true },
    /** Lower-cased. The unique index is what makes duplicate submissions impossible. */
    email: { type: String, required: true, unique: true },
    /** UAE number without +971. Also unique: the same mobile number cannot open a second lead. */
    phone: { type: String, required: true, unique: true },
    service: { type: String, required: true },
    location: { type: String, required: true },
    message: { type: String, default: "" },
    consent: { given: { type: Boolean, required: true }, at: { type: Date, required: true } },
    submissions: { type: Number, default: 1 },

    /** Random token in the Reply-To address; identifies the lead when a reply arrives. */
    replyToken: { type: String, required: true, unique: true },

    emails: {
      initial: { type: emailStateSchema, default: () => ({}) },
      thankYou: { type: emailStateSchema, default: undefined },
    },

    /** The 30-minute follow-up: its schedule and its delivery state together. */
    followUp: {
      status: {
        type: String,
        enum: ["not_scheduled", "pending", "sending", "sent", "cancelled", "failed"],
        default: "not_scheduled",
      },
      dueAt: Date,
      scheduleId: String, // QStash message id
      attempts: { type: Number, default: 0 },
      lastAttemptAt: Date,
      sentAt: Date,
      providerId: String,
      lastError: String,
    },

    /** The first reply. Later replies are only noted in the activity history. */
    reply: { receivedAt: Date, from: String, subject: String, providerId: String },
    replies: { type: Number, default: 0 },

    activity: { type: [activitySchema], default: [] },
  },
  { timestamps: true },
);

// Lets the sweep job find follow-ups that are due without scanning every lead.
leadSchema.index({ "followUp.status": 1, "followUp.dueAt": 1 });
// Newest first in the dashboard.
leadSchema.index({ createdAt: -1 });

export type LeadDocument = InferSchemaType<typeof leadSchema>;
export type ActivityType =
  | "lead_created"
  | "duplicate_submission"
  | "initial_email_sent"
  | "initial_email_failed"
  | "follow_up_scheduled"
  | "follow_up_schedule_failed"
  | "follow_up_sent"
  | "follow_up_failed"
  | "follow_up_cancelled"
  | "reply_received"
  | "thank_you_sent"
  | "thank_you_failed"
  | "email_interrupted"
  | "manual_retry";

export const Lead: Model<LeadDocument> = (models.Lead as Model<LeadDocument>) ?? model("Lead", leadSchema);

export function activity(type: ActivityType, detail?: string, at = new Date()) {
  return { type, at, detail };
}
