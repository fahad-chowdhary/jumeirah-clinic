import { type HandleUploadBody, handleUpload } from "@vercel/blob/client";
import { getUser } from "@/server/auth/session";
import { uploadsEnabled } from "@/server/media";
import { rateLimit } from "@/server/rateLimit";
import { BROCHURE_MAX_BYTES, BROCHURE_PATH_PATTERN, BROCHURE_TYPE, UPLOAD_MAX_BYTES, UPLOAD_PATH_PATTERN, UPLOAD_TYPES } from "@/lib/uploads";

/**
 * Issues short-lived upload tokens for Vercel Blob client uploads (see src/server/media.ts).
 * Only signed-in admins get one, at most 20 per 10 minutes, and each token only allows an image of
 * up to 4 MB in "content/", or the brochure: a PDF up to 10 MB in "brochure/". The folder in the
 * requested path decides which rules apply. The file then goes straight from the browser to Blob.
 */
export async function POST(request: Request) {
  if (!uploadsEnabled()) return Response.json({ error: "Image uploads are not set up." }, { status: 503 });

  const user = await getUser();
  if (!user || user.role !== "admin") return Response.json({ error: "Not allowed." }, { status: 403 });

  const limited = await rateLimit({ key: `upload:user:${user.id}`, limit: 20, windowSeconds: 600 });
  if (!limited.ok) return Response.json({ error: "Too many uploads. Please wait a few minutes." }, { status: 429 });

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        const rules = UPLOAD_PATH_PATTERN.test(pathname)
          ? { allowedContentTypes: [...UPLOAD_TYPES], maximumSizeInBytes: UPLOAD_MAX_BYTES }
          : BROCHURE_PATH_PATTERN.test(pathname)
            ? { allowedContentTypes: [BROCHURE_TYPE], maximumSizeInBytes: BROCHURE_MAX_BYTES }
            : null;
        if (!rules) throw new Error("Invalid file name.");
        return {
          ...rules,
          addRandomSuffix: true,
          validUntil: Date.now() + 5 * 60_000,
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Upload refused." }, { status: 400 });
  }
}
