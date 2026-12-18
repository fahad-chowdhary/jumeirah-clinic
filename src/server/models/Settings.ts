import "server-only";
import { model, models, type Model, Schema } from "mongoose";

/** A brochure PDF uploaded from the dashboard. */
export type StoredBrochure = { url: string; pathname: string; filename: string; size: number; uploadedBy: string; uploadedAt: Date };

const brochureSchema = new Schema<StoredBrochure>(
  { url: String, pathname: String, filename: String, size: Number, uploadedBy: String, uploadedAt: Date },
  { _id: false },
);

/**
 * Global options edited from the dashboard (Settings page). A single document, _id "global".
 * Values here replace environment variables so an admin can change them without a redeploy.
 * Every change is kept in `history` (the latest 50) with who made it and when.
 */
export type SettingsDoc = {
  _id: string;
  followUpDelayMinutes: number;
  /** Uploaded brochures (Vercel Blob), one per language. A missing one = that language's default brochure. */
  brochures?: { en?: StoredBrochure; ar?: StoredBrochure };
  updatedBy?: string;
  updatedAt?: Date;
  history: { field: string; from: unknown; to: unknown; by: string; at: Date }[];
};

const settingsSchema = new Schema<SettingsDoc>(
  {
    _id: { type: String },
    followUpDelayMinutes: { type: Number, min: 1, max: 1440 },
    brochures: new Schema({ en: brochureSchema, ar: brochureSchema }, { _id: false }),
    updatedBy: String,
    updatedAt: Date,
    history: [{ _id: false, field: String, from: Schema.Types.Mixed, to: Schema.Types.Mixed, by: String, at: Date }],
  },
  { versionKey: false },
);

export const Settings: Model<SettingsDoc> = (models.Settings as Model<SettingsDoc>) ?? model("Settings", settingsSchema);
