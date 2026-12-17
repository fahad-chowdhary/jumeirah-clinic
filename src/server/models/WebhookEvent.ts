import "server-only";
import { model, models, type Model, Schema } from "mongoose";

/**
 * Every webhook delivery we have accepted, keyed by the provider's event id. Providers retry and
 * occasionally deliver the same event twice; inserting the id first means a repeat hits the
 * unique _id and is skipped. Records delete themselves after 30 days (TTL index).
 */
const webhookEventSchema = new Schema(
  {
    _id: { type: String, required: true }, // svix-id header
    type: { type: String, required: true },
    status: { type: String, enum: ["processing", "done"], default: "processing" },
    receivedAt: { type: Date, default: () => new Date(), expires: 60 * 60 * 24 * 30 },
  },
  { versionKey: false },
);

type WebhookEventDoc = { _id: string; type: string; status: "processing" | "done"; receivedAt: Date };
export const WebhookEvent: Model<WebhookEventDoc> =
  (models.WebhookEvent as Model<WebhookEventDoc>) ?? model<WebhookEventDoc>("WebhookEvent", webhookEventSchema);
