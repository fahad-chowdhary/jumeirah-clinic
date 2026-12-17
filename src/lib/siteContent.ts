import { ARTICLES, SERVICES, SPECIALISTS } from "@/data/content";

/**
 * Landing page sections that can be edited from the dashboard (Website content).
 *
 * They share one pattern: a heading block and a list of cards. This file describes each section
 * (its fields, limits and rules) and its original content from the Figma design, so one generic
 * editor and one generic validator work for all of them. Adding another section of this kind means
 * adding an entry here and reading it in that section's component.
 */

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
};

export type SectionContent = {
  eyebrow: string;
  heading: string;
  intro?: string;
  items: ContentItem[];
};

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
    maxItems: SERVICES.length,
    note: "Services are linked to the appointment form, so they can be reordered, hidden and redescribed, but not renamed, added or deleted.",
    defaults: {
      eyebrow: "Services",
      heading: "Comprehensive care for every stage of life",
      items: SERVICES.map((s) => ({ id: s.slug, slug: s.slug, title: s.title, text: s.description, image: s.image, visible: true })),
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
      eyebrow: "Our specialists",
      heading: "Experienced doctors, dedicated to you",
      items: SPECIALISTS.map((d, i) => ({ id: `specialist-${i + 1}`, title: d.name, text: d.title, image: d.image, visible: true })),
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
      eyebrow: "Health insights",
      heading: "Expert advice for healthier living",
      intro:
        "Practical guidance from our specialists on prevention, fertility and everyday health, to help you make informed decisions about your care.",
      items: ARTICLES.map((a, i) => ({
        id: `article-${i + 1}`,
        title: a.title,
        author: "author" in a ? a.author : undefined,
        image: a.image,
        visible: true,
      })),
    },
  },
};

export const SECTION_KEYS = Object.keys(SECTIONS) as SectionKey[];
export const isSectionKey = (value: unknown): value is SectionKey => typeof value === "string" && value in SECTIONS;
