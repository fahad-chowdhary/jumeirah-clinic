import "server-only";
import { model, models, type Model, Schema } from "mongoose";
import type { ContentItem, SectionKey } from "@/lib/siteContent";

/**
 * Edited landing page sections: one document per section, _id = section key ("services", ...).
 * A missing document means "use the original content" (src/lib/siteContent.ts).
 */
export type SiteContentDoc = {
  _id: SectionKey;
  eyebrow: string;
  heading: string;
  intro?: string;
  items: ContentItem[];
  updatedBy?: string;
  updatedAt?: Date;
};

const itemSchema = new Schema<ContentItem>(
  { id: String, slug: String, title: String, text: String, author: String, image: String, visible: Boolean },
  { _id: false },
);

const siteContentSchema = new Schema<SiteContentDoc>(
  {
    _id: { type: String },
    eyebrow: String,
    heading: String,
    intro: String,
    items: [itemSchema],
    updatedBy: String,
    updatedAt: Date,
  },
  { versionKey: false, collection: "sitecontent" },
);

export const SiteContent: Model<SiteContentDoc> =
  (models.SiteContent as Model<SiteContentDoc>) ?? model("SiteContent", siteContentSchema);
