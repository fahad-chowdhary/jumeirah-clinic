import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { type ContentItem, type SectionContent, type SectionDef, type SectionKey, SECTIONS } from "@/lib/siteContent";
import { connectDb } from "./db";
import { isAllowedImage } from "./media";
import { SiteContent } from "./models/SiteContent";

export const contentTag = (key: SectionKey) => `content:${key}`;

/** Only plain, known fields leave this module (no Mongo internals in the page or the cache). */
function clean(def: SectionDef, stored: Partial<SectionContent> | null): SectionContent {
  if (!stored) return def.defaults;
  let items: ContentItem[] = (stored.items ?? []).map((item) => ({
    id: item.id,
    ...(item.slug ? { slug: item.slug } : {}),
    title: item.title,
    ...(item.text ? { text: item.text } : {}),
    ...(item.author ? { author: item.author } : {}),
    image: item.image,
    visible: item.visible !== false,
  }));
  if (def.fixedItems) {
    // Services: keep the stored order and edits, but names stay fixed, and a service is never lost.
    const known = new Map(def.defaults.items.map((item) => [item.slug, item]));
    items = items.filter((item) => item.slug && known.has(item.slug)).map((item) => ({ ...item, title: known.get(item.slug)!.title }));
    for (const original of def.defaults.items) if (!items.some((item) => item.slug === original.slug)) items.push(original);
  }
  return {
    eyebrow: stored.eyebrow ?? def.defaults.eyebrow,
    heading: stored.heading ?? def.defaults.heading,
    ...(def.header.intro ? { intro: stored.intro ?? def.defaults.intro } : {}),
    items,
  };
}

/**
 * Content for the public landing page. Cached ("use cache"), so visitors never wait for the
 * database: the cache entry for a section is refreshed the moment someone saves it (updateTag in
 * the save action), and otherwise kept for days. If the database can't be reached the original
 * content is used and cached only briefly, so the page never breaks.
 */
export async function getSection(key: SectionKey): Promise<SectionContent> {
  "use cache";
  cacheTag(contentTag(key));
  const def = SECTIONS[key];
  try {
    await connectDb();
    const stored = await SiteContent.findById(key).lean();
    cacheLife("days");
    return clean(def, stored);
  } catch (error) {
    console.error(`[content] Using the original "${key}" content:`, error instanceof Error ? error.message : error);
    cacheLife("minutes");
    return def.defaults;
  }
}

/** For the editor: always fresh, plus who changed it last. The caller checks the role. */
export async function getSectionForEdit(key: SectionKey) {
  await connectDb();
  const stored = await SiteContent.findById(key).lean();
  return { content: clean(SECTIONS[key], stored), edited: Boolean(stored), updatedBy: stored?.updatedBy, updatedAt: stored?.updatedAt };
}

export async function sectionSummaries() {
  await connectDb();
  const stored = await SiteContent.find({}, { updatedBy: 1, updatedAt: 1, items: 1 }).lean();
  return stored;
}

const text = (field: { label: string; max: number; optional?: boolean }) =>
  field.optional
    ? z.string().trim().max(field.max, `${field.label}: at most ${field.max} characters.`).optional().transform((v) => v || undefined)
    : z.string().trim().min(1, `${field.label} can't be empty.`).max(field.max, `${field.label}: at most ${field.max} characters.`);

/** Builds the validator for one section from its definition. */
function schemaFor(def: SectionDef) {
  const item = z.object({
    id: z.string().regex(/^[a-z0-9-]{1,40}$/, "Invalid item."),
    slug: z.string().optional(),
    title: def.fields.title.readOnly ? z.string() : text(def.fields.title),
    text: def.fields.text ? text(def.fields.text) : z.undefined().optional(),
    author: def.fields.author ? text(def.fields.author) : z.undefined().optional(),
    image: z.string().min(1).max(500),
    visible: z.boolean(),
  });
  return z.object({
    eyebrow: text(def.header.eyebrow),
    heading: text(def.header.heading),
    intro: def.header.intro ? text(def.header.intro) : z.undefined().optional(),
    items: z
      .array(item)
      .max(def.maxItems, `At most ${def.maxItems} ${def.itemLabel}s.`)
      .refine((items) => items.some((i) => i.visible), `Keep at least one ${def.itemLabel} visible.`)
      .refine((items) => new Set(items.map((i) => i.id)).size === items.length, "Duplicate items."),
  });
}

export type SaveResult = { ok: true } | { ok: false; message: string };

export async function saveSection(key: SectionKey, input: unknown, by: string): Promise<SaveResult> {
  const def = SECTIONS[key];
  const parsed = schemaFor(def).safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Please check the content." };
  const data = parsed.data;

  // Every image must come from the built-in library or the dashboard's uploads.
  for (const item of data.items) {
    if (!(await isAllowedImage(item.image))) return { ok: false, message: "Choose an image from the library or upload one." };
  }

  if (def.fixedItems) {
    // Exactly the original services, each once: they can't be added, removed or renamed.
    const slugs = data.items.map((i) => i.slug).sort().join();
    const expected = def.defaults.items.map((i) => i.slug).sort().join();
    if (slugs !== expected) return { ok: false, message: "Services can't be added or removed." };
  }

  await connectDb();
  await SiteContent.updateOne(
    { _id: key },
    { $set: { ...clean(def, data as Partial<SectionContent>), updatedBy: by, updatedAt: new Date() } },
    { upsert: true },
  );
  return { ok: true };
}

export async function resetSection(key: SectionKey): Promise<void> {
  await connectDb();
  await SiteContent.deleteOne({ _id: key });
}
