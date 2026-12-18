import { ARTICLE_IMAGES, SERVICE_IMAGES, SERVICE_SLUGS, SPECIALIST_IMAGES } from "@/data/content";
import type { Locale } from "@/i18n/config";
import { MESSAGES } from "@/i18n/messages";

/**
 * Landing page sections that can be edited from the dashboard (Website content).
 *
 * They share one pattern: a heading block and a list of cards. This file describes each section
 * (its fields, limits and rules) and its original content from the Figma design, so one generic
 * editor and one generic validator work for all of them. Adding another section of this kind means
 * adding an entry here and reading it in that section's component.
 *
 * Languages: English is the main text. Each text field can have an Arabic version (`ar`); an empty
 * Arabic field shows the English text on the Arabic page, so nothing is ever blank. Images, order
 * and hidden cards are shared by both languages. The original content of both languages comes from
 * src/messages/en.json and ar.json.
 */

const en = MESSAGES.en;
const ar = MESSAGES.ar;

/** Arabic versions of an item's text fields. */
export type ItemTranslation = { title?: string; text?: string; author?: string };
/** Arabic versions of a section's heading fields. */
export type HeaderTranslation = { eyebrow?: string; heading?: string; intro?: string };

export type SectionKey = "services" | "specialists" | "insights";

export type ContentItem = {
  id: string;
  /** Services only: links the card to the appointment form, emails and saved leads. */
  slug?: string;
  title: string;
  text?: string;
  author?: string;
  image: string;
  visible: boolean;
  ar?: ItemTranslation;
};

export type SectionContent = {
  eyebrow: string;
  heading: string;
  intro?: string;
  items: ContentItem[];
  ar?: HeaderTranslation;
};

/** A section in one language, as the landing page shows it. */
export type LocalizedItem = Omit<ContentItem, "ar">;
export type LocalizedSection = { eyebrow: string; heading: string; intro?: string; items: LocalizedItem[] };

type TextField = { label: string; max: number; multiline?: boolean; optional?: boolean; readOnly?: boolean; hint?: string };

export type SectionDef = {
  key: SectionKey;
  label: string;
  description: string;
  itemLabel: string;
  header: { eyebrow: TextField; heading: TextField; intro?: TextField };
  fields: { title: TextField; text?: TextField; author?: TextField };
  image: { aspect: string; hint: string };
  /** Services can't be added, removed or renamed: they are wired into the form and lead records. */
  fixedItems: boolean;
  maxItems: number;
  /** How many visible cards the layout shows (the rest are kept but not displayed). */
  shows?: number;
  note?: string;
  defaults: SectionContent;
};

export const SECTIONS: Record<SectionKey, SectionDef> = {
  services: {
    key: "services",
    label: "Services",
    description: "The blue carousel of service cards.",
    itemLabel: "service",
    header: { eyebrow: { label: "Eyebrow", max: 30 }, heading: { label: "Heading", max: 70 } },
    fields: {
      title: {
        label: "Service name",
        max: 40,
        readOnly: true,
        hint: "Fixed: the appointment form, emails and saved leads use these names.",
      },
      text: { label: "Description", max: 140, multiline: true },
    },
    image: { aspect: "341 / 225", hint: "Landscape, about 3:2" },
    fixedItems: true,
    maxItems: SERVICE_SLUGS.length,
    note: "Services are linked to the appointment form, so they can be reordered, hidden and redescribed, but not renamed, added or deleted.",
    defaults: {
      ...en.sections.services,
      ar: { ...ar.sections.services },
      items: SERVICE_SLUGS.map((slug) => ({
        id: slug,
        slug,
        title: en.services.items[slug].title,
        text: en.services.items[slug].description,
        image: SERVICE_IMAGES[slug],
        visible: true,
        ar: { title: ar.services.items[slug].title, text: ar.services.items[slug].description },
      })),
    },
  },
  specialists: {
    key: "specialists",
    label: "Specialists",
    description: "The doctor cards in the blue panel.",
    itemLabel: "specialist",
    header: { eyebrow: { label: "Eyebrow", max: 30 }, heading: { label: "Heading", max: 70 } },
    fields: {
      title: { label: "Name", max: 50 },
      text: { label: "Speciality", max: 120, multiline: true },
    },
    image: { aspect: "366 / 305", hint: "Portrait photo; faces sit in the upper part of the frame" },
    fixedItems: false,
    maxItems: 12,
    defaults: {
      ...en.sections.specialists,
      ar: { ...ar.sections.specialists },
      items: en.specialists.items.map((d, i) => ({
        id: `specialist-${i + 1}`,
        title: d.name,
        text: d.title,
        image: SPECIALIST_IMAGES[i],
        visible: true,
        ar: { title: ar.specialists.items[i].name, text: ar.specialists.items[i].title },
      })),
    },
  },
  insights: {
    key: "insights",
    label: "Health insights",
    description: "One featured article and two smaller ones.",
    itemLabel: "article",
    header: {
      eyebrow: { label: "Eyebrow", max: 30 },
      heading: { label: "Heading", max: 70 },
      intro: { label: "Introduction", max: 260, multiline: true },
    },
    fields: {
      title: { label: "Article title", max: 110, multiline: true },
      author: { label: "Author", max: 50, optional: true, hint: "Shown on the featured (first) article only." },
    },
    image: { aspect: "609 / 347", hint: "Landscape" },
    fixedItems: false,
    maxItems: 6,
    shows: 3,
    note: "The page shows the first 3 visible articles; the first one is featured.",
    defaults: {
      ...en.sections.insights,
      ar: { ...ar.sections.insights },
      items: en.insights.items.map((a, i) => ({
        id: `article-${i + 1}`,
        title: a.title,
        author: a.author || undefined,
        image: ARTICLE_IMAGES[i],
        visible: true,
        ar: { title: ar.insights.items[i].title, author: ar.insights.items[i].author || undefined },
      })),
    },
  },
};

export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[];
export const isSectionKey = (value: unknown): value is SectionKey => typeof value === "string" && value in SECTIONS;

/** The section as one language shows it: Arabic fields that are empty use the English text. */
export function localizeSection(content: SectionContent, locale: Locale): LocalizedSection {
  const strip = ({ ar: _ar, ...item }: ContentItem): LocalizedItem => item;
  if (locale === "en") return { eyebrow: content.eyebrow, heading: content.heading, intro: content.intro, items: content.items.map(strip) };
  const t = content.ar ?? {};
  return {
    eyebrow: t.eyebrow || content.eyebrow,
    heading: t.heading || content.heading,
    intro: t.intro || content.intro,
    items: content.items.map((item) => ({
      ...strip(item),
      title: item.ar?.title || item.title,
      ...(item.text !== undefined ? { text: item.ar?.text || item.text } : {}),
      ...(item.author ? { author: item.ar?.author || item.author } : {}),
    })),
  };
}

const filled = (value?: string) => Boolean(value?.trim());

/**
 * Arabic fields that are still empty while their English field has text (the Arabic page shows the
 * English text there). Used for the "Missing Arabic" badges in the dashboard.
 */
export function missingArabic(def: SectionDef, content: SectionContent) {
  const header = (["eyebrow", "heading", "intro"] as const).filter(
    (key) => (key !== "intro" || def.header.intro) && filled(content[key]) && !filled(content.ar?.[key]),
  ).length;
  const items: Record<string, number> = {};
  for (const item of content.items) {
    const count = (["title", "text", "author"] as const).filter((key) => filled(item[key]) && !filled(item.ar?.[key])).length;
    if (count) items[item.id] = count;
  }
  return { header, items, total: header + Object.values(items).reduce((sum, n) => sum + n, 0) };
}
