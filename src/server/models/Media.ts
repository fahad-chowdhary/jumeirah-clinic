import "server-only";
import { model, models, type Model, Schema } from "mongoose";

/**
 * Images uploaded from the dashboard. The file itself is in Vercel Blob; this record is what makes
 * it appear in the image picker and lets the content validator accept it.
 */
export type MediaDoc = {
  url: string;
  pathname: string;
  label: string;
  contentType: string;
  size: number;
  uploadedBy: string;
  createdAt: Date;
};

const mediaSchema = new Schema<MediaDoc>(
  {
    url: { type: String, required: true, unique: true },
    pathname: { type: String, required: true },
    label: { type: String, required: true },
    contentType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false }, versionKey: false },
);

export const Media: Model<MediaDoc> = (models.Media as Model<MediaDoc>) ?? model("Media", mediaSchema);
