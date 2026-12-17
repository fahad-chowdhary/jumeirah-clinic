/**
 * Images editors can choose in the dashboard's content editor. They ship with the site in
 * public/images, so they are served and resized by Vercel's image CDN. Uploads (a storage provider)
 * would add to this list.
 */
export const IMAGE_LIBRARY = [
  { src: "/images/service-womens-health.webp", label: "Women’s health" },
  { src: "/images/service-mens-health.webp", label: "Men’s health" },
  { src: "/images/service-general-medicine.webp", label: "General medicine" },
  { src: "/images/service-wellness.webp", label: "Wellness" },
  { src: "/images/service-fibroid.webp", label: "Fibroid clinic" },
  { src: "/images/specialist-fadi-mirza.webp", label: "Prof. Fadi Mirza" },
  { src: "/images/specialist-ahmad-fakih.webp", label: "Dr. Ahmad Fakih" },
  { src: "/images/specialist-wael-lakkis.webp", label: "Dr. Wael G. Lakkis" },
  { src: "/images/article-circumcision.webp", label: "Article: consultation" },
  { src: "/images/article-fertility.webp", label: "Article: fertility" },
  { src: "/images/article-checkups.webp", label: "Article: check-ups" },
  { src: "/images/hero.webp", label: "Clinic interior" },
  { src: "/images/welcome-video.webp", label: "Welcome" },
  { src: "/images/form-panel-1.webp", label: "Care team 1" },
  { src: "/images/form-panel-2.webp", label: "Care team 2" },
  { src: "/images/form-panel-3.webp", label: "Care team 3" },
  { src: "/images/form-panel-4.webp", label: "Care team 4" },
  { src: "/images/form-panel-5.webp", label: "Care team 5" },
] as const;

export const isLibraryImage = (src: string) => IMAGE_LIBRARY.some((image) => image.src === src);
