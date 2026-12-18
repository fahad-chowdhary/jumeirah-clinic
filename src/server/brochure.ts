import "server-only";
import { del, head } from "@vercel/blob";
import { type Locale, LOCALES } from "@/i18n/config";
import { BROCHURE_FOLDER, BROCHURE_MAX_BYTES, BROCHURE_TYPE, DEFAULT_BROCHURES } from "@/lib/uploads";
import { connectDb } from "./db";
import { uploadsEnabled } from "./media";
import { Settings } from "./models/Settings";

/**
 * The clinic brochure, one per language. Every link (brochure email, header, footer, search)
 * points to /brochure.pdf (English) or /brochure.pdf?lang=ar (Arabic), which redirects to the
 * current file (src/app/brochure.pdf/route.ts). Replacing a brochure therefore updates every link
 * at once, including emails that were sent earlier.
 *
 * Uploads use the same Vercel Blob client-upload flow as images (see media.ts): the upload route
 * only allows PDFs up to 10 MB in the "brochure/" folder, and registerBrochure() checks the stored
 * file itself before switching to it.
 */

export type BrochureInfo =
  | { custom: false; href: string }
  | { custom: true; href: string; filename: string; size: number; uploadedBy: string; uploadedAt: Date };

async function storedBrochures() {
  await connectDb();
  return (await Settings.findById("global", { brochures: 1 }).lean())?.brochures ?? {};
}

function info(locale: Locale, stored?: { url: string; filename: string; size: number; uploadedBy: string; uploadedAt: Date }): BrochureInfo {
  if (!stored?.url) return { custom: false, href: DEFAULT_BROCHURES[locale] };
  return { custom: true, href: stored.url, filename: stored.filename, size: stored.size, uploadedBy: stored.uploadedBy, uploadedAt: stored.uploadedAt };
}

export async function getBrochure(locale: Locale): Promise<BrochureInfo> {
  return info(locale, (await storedBrochures())[locale]);
}

export async function getBrochures(): Promise<Record<Locale, BrochureInfo>> {
  const stored = await storedBrochures();
  return Object.fromEntries(LOCALES.map((locale) => [locale, info(locale, stored[locale])])) as Record<Locale, BrochureInfo>;
}

function isOurBrochureUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com") && url.pathname.startsWith(`/${BROCHURE_FOLDER}`);
  } catch {
    return false;
  }
}

/** A real PDF starts with "%PDF-", whatever its name or declared type says. */
async function startsLikePdf(url: string): Promise<boolean> {
  const response = await fetch(url, { headers: { Range: "bytes=0-7" }, cache: "no-store" });
  if (!response.ok) return false;
  // Read the (8-byte) body in full: cancelling a partly read stream from Next's server fetch never
  // settles. If a server ignored the Range header this reads the whole file, which is at most 10 MB.
  const start = new Uint8Array(await response.arrayBuffer()).subarray(0, 5);
  return new TextDecoder().decode(start) === "%PDF-";
}

const record = (from: unknown, to: unknown, by: string) => ({ field: "brochure", from, to, by, at: new Date() });

export async function registerBrochure(
  url: string,
  filename: string,
  by: string,
  locale: Locale,
): Promise<{ ok: boolean; message: string }> {
  if (!uploadsEnabled()) return { ok: false, message: "Uploads are not set up." };
  if (!isOurBrochureUrl(url)) return { ok: false, message: "That is not an uploaded brochure." };

  let blob;
  try {
    blob = await head(url);
  } catch {
    return { ok: false, message: "The upload could not be found. Please try again." };
  }
  if (blob.contentType !== BROCHURE_TYPE || blob.size > BROCHURE_MAX_BYTES || !(await startsLikePdf(blob.url))) {
    await del(blob.url).catch(() => {});
    return { ok: false, message: "That file is not a valid PDF (up to 10 MB)." };
  }

  await connectDb();
  const name = filename.trim().slice(0, 80) || "brochure.pdf";
  const language = locale === "ar" ? "Arabic" : "English";
  const previous = await Settings.findOneAndUpdate(
    { _id: "global" },
    {
      $set: { [`brochures.${locale}`]: { url: blob.url, pathname: blob.pathname, filename: name, size: blob.size, uploadedBy: by, uploadedAt: new Date() } },
      $push: { history: { $each: [record(`${language}: previous brochure`, `${language}: ${name}`, by)], $slice: -50 } },
    },
    { upsert: true, returnDocument: "before" },
  ).lean();
  // The old file is no longer linked anywhere: /brochure.pdf now points to the new one.
  const old = previous?.brochures?.[locale]?.url;
  if (old && old !== blob.url) await del(old).catch(() => {});
  return { ok: true, message: `"${name}" is now the ${language} brochure. Every ${language} brochure link opens it, including emails already sent.` };
}

export async function restoreDefaultBrochure(by: string, locale: Locale): Promise<{ ok: boolean; message: string }> {
  await connectDb();
  const language = locale === "ar" ? "Arabic" : "English";
  const previous = await Settings.findOneAndUpdate(
    { _id: "global", [`brochures.${locale}`]: { $exists: true } },
    {
      $unset: { [`brochures.${locale}`]: 1 },
      $push: { history: { $each: [record(`${language}: uploaded brochure`, `${language}: default brochure`, by)], $slice: -50 } },
    },
    { returnDocument: "before" },
  ).lean();
  const old = previous?.brochures?.[locale]?.url;
  if (old && uploadsEnabled()) await del(old).catch(() => {});
  return { ok: true, message: `The default ${language} brochure is back.` };
}
