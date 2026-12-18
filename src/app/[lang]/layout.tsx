import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { MotionProvider } from "@/components/ui/MotionProvider";
import { I18nProvider } from "@/i18n/client";
import { dirOf, isLocale, LOCALES } from "@/i18n/config";
import { clientMessages, getMessages, searchIndex } from "@/i18n/messages";
import { fontVariables } from "../fonts";
import "../globals.css";

/** Both languages are prebuilt: /en and /ar are static pages. */
export async function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!isLocale(lang)) return {};
  const t = getMessages(lang).meta;
  return {
    metadataBase: new URL(process.env.APP_URL ?? "https://jumeirah-clinic.vercel.app"),
    title: t.title,
    description: t.description,
    // Tells search engines the two pages are translations of each other.
    alternates: { canonical: `/${lang}`, languages: { en: "/en", ar: "/ar", "x-default": "/" } },
    openGraph: {
      title: t.ogTitle,
      description: t.ogDescription,
      images: ["/images/hero.webp"],
      type: "website",
      locale: lang === "ar" ? "ar_AE" : "en_AE",
      alternateLocale: lang === "ar" ? "en_AE" : "ar_AE",
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#4a7396",
};

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  const t = getMessages(lang);
  return (
    <html lang={lang} dir={dirOf(lang)} className={fontVariables}>
      <body>
        <a
          href="#main"
          className="fixed start-4 top-4 z-[200] -translate-y-24 rounded-full bg-black px-5 py-3 font-medium text-white transition-transform focus:translate-y-0"
        >
          {t.meta.skipLink}
        </a>
        <I18nProvider value={{ locale: lang, t: clientMessages(lang), searchIndex: searchIndex(lang) }}>
          <MotionProvider>{children}</MotionProvider>
        </I18nProvider>
      </body>
    </html>
  );
}
