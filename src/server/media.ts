import "server-only";
import { del, head } from "@vercel/blob";
import { isLibraryImage } from "@/data/imageLibrary";
import { UPLOAD_FOLDER, UPLOAD_MAX_BYTES, UPLOAD_TYPES } from "@/lib/uploads";
import { connectDb } from "./db";
import { env } from "./env";
import { Media } from "./models/Media";
import { SiteContent } from "./models/SiteContent";

/**
 * Uploaded images (Vercel Blob). This is the only file that talks to the storage provider, like
 * email/send.ts for email: moving to Cloudflare R2 or S3 would mean changing this file and the
 * upload route.
 *
 * How an upload works:
 * 1. The browser asks /api/admin/upload for a short-lived upload token. Only signed-in admins get
 *    one, limited to image types, 4 MB and the "content/" folder.
 * 2. The browser sends the file straight to Vercel Blob (it never passes through our functions,
 *    which have a ~4.5 MB request limit).
 * 3. The browser calls registerUpload(). The server asks Blob for the file's real type and size
 *    (it does not trust the browser) and records it, so it appears in the picker.
 */

export const uploadsEnabled = () => Boolean(env().BLOB_READ_WRITE_TOKEN);

export type MediaItem = { id: string; src: string; label: string; size: number; uploadedBy: string; createdAt: Date };

export async function listMedia(): Promise<MediaItem[]> {
  await connectDb();
  const items = await Media.find().sort({ createdAt: -1 }).limit(200).lean();
  return items.map((m) => ({ id: String(m._id), src: m.url, label: m.label, size: m.size, uploadedBy: m.uploadedBy, createdAt: m.createdAt }));
}

/** True for images from the built-in library or uploaded through the dashboard. */
export async function isAllowedImage(src: string): Promise<boolean> {
  if (isLibraryImage(src)) return true;
  await connectDb();
  return Boolean(await Media.exists({ url: src }));
}

function isOurBlobUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com") && url.pathname.startsWith(`/${UPLOAD_FOLDER}`);
  } catch {
    return false;
  }
}

export type MediaResult = { ok: true; item: MediaItem } | { ok: false; message: string };

export async function registerUpload(url: string, label: string, by: string): Promise<MediaResult> {
  if (!uploadsEnabled()) return { ok: false, message: "Image uploads are not set up." };
  if (!isOurBlobUrl(url)) return { ok: false, message: "That is not an uploaded image." };

  let blob;
  try {
    blob = await head(url);
  } catch {
    return { ok: false, message: "The upload could not be found. Please try again." };
  }
  if (!(UPLOAD_TYPES as readonly string[]).includes(blob.contentType) || blob.size > UPLOAD_MAX_BYTES) {
    await del(url).catch(() => {});
    return { ok: false, message: "Only JPG, PNG, WebP or AVIF images up to 4 MB." };
  }

  await connectDb();
  const doc = await Media.findOneAndUpdate(
    { url: blob.url },
    { $setOnInsert: { url: blob.url, pathname: blob.pathname, label: label.trim().slice(0, 60) || "Uploaded image", contentType: blob.contentType, size: blob.size, uploadedBy: by } },
    { upsert: true, returnDocument: "after" },
  ).lean();
  return {
    ok: true,
    item: { id: String(doc!._id), src: doc!.url, label: doc!.label, size: doc!.size, uploadedBy: doc!.uploadedBy, createdAt: doc!.createdAt },
  };
}

/** Deletes an uploaded image, but only when no section uses it (so the website never shows a broken image). */
export async function deleteMedia(id: string): Promise<{ ok: boolean; message: string }> {
  await connectDb();
  const media = await Media.findById(id).lean();
  if (!media) return { ok: false, message: "Image not found." };
  const usedIn = await SiteContent.find({ "items.image": media.url }, { _id: 1 }).lean();
  if (usedIn.length) {
    return { ok: false, message: `This image is used in ${usedIn.map((s) => s._id).join(", ")}. Choose another image there first.` };
  }
  await del(media.url);
  await Media.deleteOne({ _id: media._id });
  return { ok: true, message: "Image deleted." };
}
