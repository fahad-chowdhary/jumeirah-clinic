import { connection } from "next/server";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { DEFAULT_BROCHURES } from "@/lib/uploads";
import { getBrochure } from "@/server/brochure";

/**
 * /brochure.pdf (English) and /brochure.pdf?lang=ar (Arabic): the permanent brochure links
 * (emails, header, footer, search). They redirect to the current brochure of that language, so
 * replacing it in the dashboard updates every link, old emails included.
 */
export async function GET(request: Request) {
  await connection(); // always answered at request time, never prerendered
  const requested = new URL(request.url).searchParams.get("lang");
  const locale = isLocale(requested) ? requested : DEFAULT_LOCALE;
  let href: string = DEFAULT_BROCHURES[locale];
  try {
    href = (await getBrochure(locale)).href;
  } catch (error) {
    console.error("[brochure] Falling back to the default brochure:", error instanceof Error ? error.message : error);
  }
  return new Response(null, {
    status: 307,
    headers: { Location: new URL(href, request.url).toString(), "Cache-Control": "no-store" },
  });
}
