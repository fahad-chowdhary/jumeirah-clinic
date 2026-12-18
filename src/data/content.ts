/**
 * Structure of the landing page: slugs, images, links and numbers. All visible text lives in
 * src/messages/en.json and ar.json (one file per language). This file has no text, so client
 * components can import it without pulling a dictionary into the browser bundle.
 */

export const CONTACT = {
  phoneDisplay: "800-522823",
  phoneHref: "tel:800522823",
  mohLicence: "Q7CVRMJP-060826",
} as const;

/** Placeholder clip (CC0, hosted by MDN). The brief allows a placeholder video. */
export const WELCOME_VIDEO_SRC = "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

/** Services are fixed: their slugs are stored on every lead and drive the form and emails. */
export const SERVICE_SLUGS = ["womens-health", "mens-health", "general-medicine", "wellness", "fibroid"] as const;
export type ServiceSlug = (typeof SERVICE_SLUGS)[number];

export const SERVICE_IMAGES: Record<ServiceSlug, string> = {
  "womens-health": "/images/service-womens-health.webp",
  "mens-health": "/images/service-mens-health.webp",
  "general-medicine": "/images/service-general-medicine.webp",
  wellness: "/images/service-wellness.webp",
  fibroid: "/images/service-fibroid.webp",
};

/** Form "Preferred location" options: the bold lines of the footer Branches column in Figma. */
export const LOCATION_VALUES = ["al-wasl-branch", "al-manara-al-wasl-rd", "dubai-uae"] as const;
export type LocationValue = (typeof LOCATION_VALUES)[number];

/** Numbers of the Welcome statistics; their labels are in the messages files (welcome.stats). */
export const STATS = [
  { value: 2, pad: 2, suffix: "" },
  { value: 14, pad: 0, suffix: "+" },
  { value: 4, pad: 2, suffix: "" },
  { value: 360, pad: 0, suffix: "°" },
] as const;

/** Photos of the specialists, in the same order as specialists.items in the messages files. */
export const SPECIALIST_IMAGES = [
  "/images/specialist-fadi-mirza.webp",
  "/images/specialist-ahmad-fakih.webp",
  "/images/specialist-wael-lakkis.webp",
] as const;

/** Photos of the articles, in the same order as insights.items in the messages files. */
export const ARTICLE_IMAGES = [
  "/images/article-circumcision.webp",
  "/images/article-fertility.webp",
  "/images/article-checkups.webp",
] as const;

/** Icons of the three care steps, in the same order as care.steps in the messages files. */
export const CARE_STEP_ICONS = ["/icons/step-listen.png", "/icons/step-plan.png", "/icons/step-protect.png"] as const;

/** Sections, used by the menu panel; labels are in messages (nav.<key>). */
export const NAV_LINKS = [
  { key: "welcome", href: "#welcome" },
  { key: "services", href: "#services" },
  { key: "howWeCare", href: "#how-we-care" },
  { key: "specialists", href: "#specialists" },
  { key: "insights", href: "#insights" },
  { key: "appointment", href: "#appointment" },
  { key: "contact", href: "#contact" },
] as const;

export type SearchItem = { label: string; group: string; href: string; keywords?: string };
