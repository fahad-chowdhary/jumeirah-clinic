import "server-only";
import { type InferSchemaType, model, models, type Model, Schema } from "mongoose";

/** Footer newsletter signups. The unique email index makes repeat signups harmless. */
const subscriberSchema = new Schema(
  { email: { type: String, required: true, unique: true } },
  { timestamps: true },
);

export type SubscriberDocument = InferSchemaType<typeof subscriberSchema>;
export const Subscriber: Model<SubscriberDocument> =
  (models.Subscriber as Model<SubscriberDocument>) ?? model("Subscriber", subscriberSchema);
