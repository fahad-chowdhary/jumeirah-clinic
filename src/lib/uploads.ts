/** Rules for images uploaded from the dashboard. Shared by the browser (early checks) and the server. */
export const UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"] as const;
export const UPLOAD_MAX_BYTES = 4 * 1024 * 1024; // 4 MB
export const UPLOAD_FOLDER = "content/";
export const UPLOAD_HINT = "JPG, PNG, WebP or AVIF, up to 4 MB. Vercel resizes and compresses it for each screen.";

const EXTENSIONS: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif" };

/** A safe storage path from the original file name, e.g. "content/dr-sara-khan.jpg". */
export function uploadPathFor(fileName: string, type: string): string {
  const base =
    fileName
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "image";
  return `${UPLOAD_FOLDER}${base}.${EXTENSIONS[type] ?? "jpg"}`;
}

export const UPLOAD_PATH_PATTERN = /^content\/[a-z0-9-]{1,40}\.(jpg|png|webp|avif)$/;
