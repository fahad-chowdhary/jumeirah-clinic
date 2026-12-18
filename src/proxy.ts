import { type NextRequest, NextResponse } from "next/server";
import { DEFAULT_LOCALE, isLocale, type Locale, LOCALE_COOKIE } from "@/i18n/config";

/**
 * Sends visitors who open an address without a language (/, /coming-soon, an old email link) to
 * the same page in their language: the one they last picked with the language switch, otherwise
 * the first of English or Arabic in their browser's language list, otherwise English.
 * The dashboard, the API, the brochure and files are not affected (see the matcher).
 */
function preferredLocale(request: NextRequest): Locale {
  const saved = request.cookies.get(LOCALE_COOKIE)?.value;
  if (isLocale(saved)) return saved;
  const ranked = (request.headers.get("accept-language") ?? "")
    .split(",")
    .map((part) => {
      const [tag, ...rest] = part.trim().toLowerCase().split(";");
      const q = Number(rest.find((p) => p.trim().startsWith("q="))?.split("=")[1] ?? 1);
      return { lang: tag.split("-")[0], q: Number.isFinite(q) ? q : 0 };
    })
    .filter((entry) => entry.q > 0)
    .sort((a, b) => b.q - a.q);
  return ranked.map((entry) => entry.lang).find(isLocale) ?? DEFAULT_LOCALE;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1];
  if (isLocale(first)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${preferredLocale(request)}${pathname === "/" ? "" : pathname}`;
  const response = NextResponse.redirect(url, 307);
  // The answer depends on these request headers, so shared caches must not reuse it for others.
  response.headers.set("Vary", "Accept-Language, Cookie");
  return response;
}

export const config = {
  // Everything except the dashboard, the API, Next.js internals and files (anything with a dot,
  // such as /brochure.pdf, /icon.svg or /images/hero.webp).
  matcher: ["/((?!admin|api|_next|.*\\..*).*)"],
};
