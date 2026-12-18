import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { isLocale, localePath } from "@/i18n/config";
import { getMessages, type Messages } from "@/i18n/messages";
import { getT } from "@/i18n/server";

export async function generateMetadata({ params }: PageProps<"/[lang]/coming-soon">): Promise<Metadata> {
  const { lang } = await params;
  return { title: getMessages(isLocale(lang) ? lang : "en").comingSoon.metaTitle, robots: { index: false } };
}

/** Reads ?page= at request time, so it streams in inside a Suspense boundary. */
async function PageTitle({ searchParams, t }: { searchParams: PageProps<"/[lang]/coming-soon">["searchParams"]; t: Messages["comingSoon"] }) {
  const { page } = await searchParams;
  const pages: Record<string, string> = t.pages;
  return <>{(typeof page === "string" && pages[page]) || t.fallback}</>;
}

/** Placeholder for pages outside this assessment's scope (links from the page and from emails). */
export default async function ComingSoon({ searchParams }: PageProps<"/[lang]/coming-soon">) {
  const { locale, t } = await getT();
  return (
    <main className="grid min-h-svh place-items-center bg-cream px-6 py-16 text-center">
      <div className="max-w-md">
        <Image src="/icons/logo-mark-blue.svg" alt="" width={62} height={61} className="mx-auto" />
        <p className="t-eyebrow mt-8 text-sand-deep">{t.comingSoon.eyebrow}</p>
        <h1 className="t-h2 mt-3">
          <Suspense fallback={t.comingSoon.fallback}>
            <PageTitle searchParams={searchParams} t={t.comingSoon} />
          </Suspense>
        </h1>
        <p className="t-body mt-4 text-black/70">{t.comingSoon.text}</p>
        <Link href={localePath(locale, "#appointment")} className="btn btn-sand mt-8">
          {t.common.bookAppointment}
        </Link>
        <p className="mt-4">
          <Link href={localePath(locale)} className="link-arrow text-black/70">
            {t.comingSoon.home}
          </Link>
        </p>
      </div>
    </main>
  );
}
