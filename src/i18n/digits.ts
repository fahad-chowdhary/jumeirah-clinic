import type { Locale } from "./config";

const ARABIC_INDIC = "٠١٢٣٤٥٦٧٨٩";

/**
 * Numbers on the Arabic page use Arabic-Indic digits (١٤ rather than 14). Phone numbers, the
 * licence number and email addresses stay in 0-9 because people dial and copy them, so only pass
 * numbers that are read, not typed.
 */
export function localDigits(value: string | number, locale: Locale): string {
  const text = String(value);
  return locale === "ar" ? text.replace(/[0-9]/g, (d) => ARABIC_INDIC[Number(d)]) : text;
}
