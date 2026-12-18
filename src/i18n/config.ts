/**
 * Languages of the public website. Safe to import anywhere: the browser, the server, the proxy
 * and Node scripts. The text itself lives in src/messages/<locale>.json.
 */
export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

/** Remembers the language a visitor picked with the language switch. */
export const LOCALE_COOKIE = "jac_lang";

export const isLocale = (value: unknown): value is Locale => typeof value === "string" && (LOCALES as readonly string[]).includes(value);
export const dirOf = (locale: Locale): "ltr" | "rtl" => (locale === "ar" ? "rtl" : "ltr");
export const otherLocale = (locale: Locale): Locale => (locale === "ar" ? "en" : "ar");

/** Language names, each written in its own language. */
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", ar: "العربية" };

/** A path on the localized site: localePath("ar", "/coming-soon?page=privacy") → "/ar/coming-soon?page=privacy". */
export const localePath = (locale: Locale, path = "") => `/${locale}${path}`;

/** Every brochure link goes through /brochure.pdf, which serves the current file for that language. */
export const brochureHref = (locale: Locale) => (locale === "ar" ? "/brochure.pdf?lang=ar" : "/brochure.pdf");
