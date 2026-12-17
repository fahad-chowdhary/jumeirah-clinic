/**
 * Landing page content. Text is taken from the Figma design; changes made for the
 * brief's "Typography and content refinement" are marked "refined" and listed in the README.
 */

export const CONTACT = {
  phoneDisplay: "800-522823",
  phoneHref: "tel:800522823",
  brochureHref: "/brochure.pdf",
  mohLicence: "Q7CVRMJP-060826",
} as const;

/** Placeholder clip (CC0, hosted by MDN). The brief allows a placeholder video. */
export const WELCOME_VIDEO_SRC =
  "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4";

export type ServiceSlug = "womens-health" | "mens-health" | "general-medicine" | "wellness" | "fibroid";

export const SERVICES: {
  slug: ServiceSlug;
  title: string;
  description: string;
  image: string;
  imagePosition?: string;
}[] = [
  {
    slug: "womens-health",
    title: "Women’s Health",
    description:
      "Personalized care supporting women through every stage of life, from routine health to specialized treatments.",
    image: "/images/service-womens-health.webp",
  },
  {
    slug: "mens-health",
    title: "Men’s Health",
    description:
      "Comprehensive healthcare focused on prevention, wellness, and the unique health needs of men.",
    image: "/images/service-mens-health.webp",
  },
  {
    slug: "general-medicine",
    title: "General Medicine",
    description:
      "Expert care for everyday health, preventive screenings, chronic conditions, and ongoing medical needs.",
    image: "/images/service-general-medicine.webp",
  },
  {
    slug: "wellness",
    title: "Wellness",
    description:
      "A whole-person approach combining medical expertise, prevention, nutrition, and personalized wellbeing plans.",
    image: "/images/service-wellness.webp",
  },
  {
    slug: "fibroid",
    title: "Fibroid Clinic",
    description: "Comprehensive assessment and treatment options for uterine fibroids.",
    image: "/images/service-fibroid.webp",
  },
];

/** Options for "What are you looking for?" in the appointment form. */
export const SERVICE_OPTIONS = [
  ...SERVICES.map((s) => ({ value: s.slug, label: s.title })),
  { value: "other", label: "Something else" },
] as const;

/** Branches, used by the form's location options and by the search box. */
export const BRANCHES = [
  { value: "al-wasl", name: "Al Wasl branch" },
  { value: "dubai-healthcare-city", name: "Dubai Healthcare City branch" },
] as const;

/** Footer Branches column, exactly as in Figma: a bold first line and a regular second line. */
export const FOOTER_BRANCH_LINES = [
  { title: "Al Wasl branch", text: "Dubai Healthcare City branch" },
  { title: "Al Manara, Al Wasl Rd", text: "Al Razi Building 64, Block F," },
  { title: "Dubai, UAE", text: "Dubai Healthcare City, Dubai, UAE" },
] as const;

export const LOCATION_OPTIONS = [
  ...BRANCHES.map((b) => ({ value: b.value, label: b.name })),
  { value: "no-preference", label: "No preference" },
] as const;

export const STATS = [
  { value: 2, pad: 2, suffix: "", label: "Dubai Locations" },
  { value: 14, pad: 0, suffix: "+", label: "Medical Specialists" },
  { value: 4, pad: 2, suffix: "", label: "Core Care Areas" },
  { value: 360, pad: 0, suffix: "°", label: "Patient-Centered Care" },
] as const;

export const SPECIALISTS = [
  {
    name: "Prof. Fadi Mirza",
    title: "Consultant Obstetrics & Gynecology, Consultant Maternal Fetal Medicine",
    image: "/images/specialist-fadi-mirza.webp",
  },
  {
    name: "Dr. Ahmad Fakih",
    // refined: "and" -> "&" to match the other two cards
    title: "Consultant Obstetrics & Gynecology, Reproductive Medicine & Infertility",
    image: "/images/specialist-ahmad-fakih.webp",
  },
  {
    name: "Dr. Wael G. Lakkis",
    title: "Consultant Obstetrics & Gynecology",
    image: "/images/specialist-wael-lakkis.webp",
  },
] as const;

export const ARTICLES = [
  {
    title: "Adult Circumcision: Why This Uncommon Topic Deserves Attention",
    author: "Dr. Asheesh Kaul",
    image: "/images/article-circumcision.webp",
  },
  {
    title: "Know Your Numbers: A Man’s Guide to Fertility",
    image: "/images/article-fertility.webp",
  },
  {
    title: "The Importance of Regular Check-ups: Preventive Measures for Long-Term Health",
    image: "/images/article-checkups.webp",
  },
] as const;

export const CARE_STEPS = [
  {
    icon: "/icons/step-listen.png",
    title: "Understand your needs.",
    text: "We begin by listening to your concerns, health goals, and individual needs.",
  },
  {
    icon: "/icons/step-plan.png",
    title: "Plan your care.",
    text: "Together we agree on tests, treatment and timings that fit your life.",
  },
  {
    icon: "/icons/step-protect.png",
    title: "Stay supported.",
    text: "We follow up after every visit, so your care continues between appointments.",
  },
] as const;

export const CARE_CHIPS = [
  "Understand your needs",
  "Explore your options",
  "Choose your care",
  "Move forward with confidence",
] as const;

/** Sections, used by the menu panel and the search box. */
export const NAV_LINKS = [
  { label: "About JAC", href: "#welcome" },
  { label: "Services", href: "#services" },
  { label: "How we care", href: "#how-we-care" },
  { label: "Specialists", href: "#specialists" },
  { label: "Health insights", href: "#insights" },
  { label: "Book an appointment", href: "#appointment" },
  { label: "Contact", href: "#contact" },
] as const;

export type SearchItem = { label: string; group: string; href: string; keywords?: string };

export const SEARCH_INDEX: SearchItem[] = [
  ...SERVICES.map((s) => ({
    label: s.title,
    group: "Service",
    href: "#services",
    keywords: s.description,
  })),
  ...SPECIALISTS.map((s) => ({
    label: s.name,
    group: "Specialist",
    href: "#specialists",
    keywords: s.title,
  })),
  ...ARTICLES.map((a) => ({ label: a.title, group: "Article", href: "#insights" })),
  // Location results point at the footer Branches column; its Figma text is searchable too.
  ...BRANCHES.map((b) => ({
    label: b.name,
    group: "Location",
    href: "#contact",
    keywords: FOOTER_BRANCH_LINES.map((l) => `${l.title} ${l.text}`).join(" "),
  })),
  { label: "Book an appointment", group: "Page", href: "#appointment", keywords: "booking consultation visit" },
  { label: "Download brochure", group: "Page", href: CONTACT.brochureHref, keywords: "pdf brochure" },
];
