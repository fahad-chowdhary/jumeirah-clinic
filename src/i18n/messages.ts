import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import { brochureHref, type Locale } from "./config";
import {
  ARTICLE_IMAGES,
  LOCATION_VALUES,
  type LocationValue,
  type SearchItem,
  SERVICE_IMAGES,
  SERVICE_SLUGS,
  type ServiceSlug,
  SPECIALIST_IMAGES,
} from "@/data/content";

/**
 * The website's text in each language. Import this on the server only (server components, API
 * routes, emails, the dashboard): it brings in both dictionaries. Client components get their
 * part through I18nProvider (src/i18n/client.tsx).
 */
export type Messages = typeof en;

// Compile-time check: the Arabic file must have every key the English one has.
const arabic: Messages = ar;

export const MESSAGES: Record<Locale, Messages> = { en, ar: arabic };
export const getMessages = (locale: Locale): Messages => MESSAGES[locale];

/** The namespaces client components use; only these are sent to the browser. */
const CLIENT_NAMESPACES = [
  "common",
  "language",
  "header",
  "nav",
  "region",
  "search",
  "hero",
  "video",
  "services",
  "care",
  "carousel",
  "form",
  "locations",
  "subscribe",
] as const;
export type ClientMessages = Pick<Messages, (typeof CLIENT_NAMESPACES)[number]>;

export function clientMessages(locale: Locale): ClientMessages {
  const all = MESSAGES[locale];
  return Object.fromEntries(CLIENT_NAMESPACES.map((key) => [key, all[key]])) as ClientMessages;
}

export const serviceTitle = (slug: string, locale: Locale = "en") =>
  MESSAGES[locale].services.items[slug as ServiceSlug]?.title ?? slug;
export const locationLabel = (value: string, locale: Locale = "en") =>
  MESSAGES[locale].locations[value as LocationValue] ?? value;

export const services = (locale: Locale) =>
  SERVICE_SLUGS.map((slug) => ({ slug, image: SERVICE_IMAGES[slug], ...MESSAGES[locale].services.items[slug] }));
export const specialists = (locale: Locale) =>
  MESSAGES[locale].specialists.items.map((doctor, i) => ({ ...doctor, image: SPECIALIST_IMAGES[i] }));
export const articles = (locale: Locale) =>
  MESSAGES[locale].insights.items.map((article, i) => ({ ...article, image: ARTICLE_IMAGES[i] }));
export const locationOptions = (locale: Locale) =>
  LOCATION_VALUES.map((value) => ({ value, label: MESSAGES[locale].locations[value] }));

/** What the header search box can find, in one language. */
export function searchIndex(locale: Locale): SearchItem[] {
  const t = MESSAGES[locale];
  const g = t.search.groups;
  return [
    ...services(locale).map((s) => ({ label: s.title, group: g.service, href: "#services", keywords: s.description })),
    ...specialists(locale).map((d) => ({ label: d.name, group: g.specialist, href: "#specialists", keywords: d.title })),
    ...articles(locale).map((a) => ({ label: a.title, group: g.article, href: "#insights" })),
    // The same three locations as the footer Branches column and the form's location options.
    ...t.branches.map((b) => ({ label: b.title, group: g.location, href: "#contact", keywords: b.text })),
    { label: t.nav.appointment, group: g.page, href: "#appointment", keywords: t.search.bookKeywords },
    { label: t.search.brochure, group: g.page, href: brochureHref(locale), keywords: t.search.brochureKeywords },
  ];
}
