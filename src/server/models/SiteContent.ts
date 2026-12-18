import "server-only";
import { model, models, type Model, Schema } from "mongoose";
import type { ContentItem, HeaderTranslation, SectionKey } from "@/lib/siteContent";

/**
 * Edited landing page sections: one document per section, _id = section key ("services", ...).
 * A missing document means "use the original content" (src/lib/siteContent.ts).
 * `ar` holds the Arabic version of the text fields, on the section and on each item.
 */
export type SiteContentDoc = {
  _id: SectionKey;
  eyebrow: string;
  heading: string;
  intro?: string;
  items: ContentItem[];
  ar?: HeaderTranslation;
  updatedBy?: string;
  updatedAt?: Date;
};

const itemSchema = new Schema<ContentItem>(
  {
    id: String,
    slug: String,
    title: String,
    text: String,
    author: String,
    image: String,
    visible: Boolean,
    ar: new Schema({ title: String, text: String, author: String }, { _id: false }),
  },
  { _id: false },
);

const siteContentSchema = new Schema<SiteContentDoc>(
  {
    _id: { type: String },
    eyebrow: String,
    heading: String,
    intro: String,
    items: [itemSchema],
    ar: new Schema({ eyebrow: String, heading: String, intro: String }, { _id: false }),
    updatedBy: String,
    updatedAt: Date,
  },
  { versionKey: false, collection: "sitecontent" },
);

export const SiteContent: Model<SiteContentDoc> =
  (models.SiteContent as Model<SiteContentDoc>) ?? model("SiteContent", siteContentSchema);
