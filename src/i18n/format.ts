import type { Locale } from "./config";
import { localDigits } from "./digits";

/**
 * Fills "{name}" placeholders: format("Thank you, {name}.", { name: "Sara" }). Unknown ones are left
 * as they are. With a locale, number values are written in that page's digits (١٤ on the Arabic page).
 */
export function format(template: string, values: Record<string, string | number>, locale?: Locale): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    if (!(key in values)) return match;
    const value = values[key];
    return typeof value === "number" && locale ? localDigits(value, locale) : String(value);
  });
}
