import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Coming soon | Jumeirah American Clinic",
  robots: { index: false },
};

const PAGES: Record<string, string> = {
  article: "Health article",
  specialists: "Our specialists",
  leadership: "Leadership",
  insurance: "Insurance",
  privacy: "Privacy Policy",
  consultation: "Book a consultation",
};

/** Reads ?page= at request time, so it streams in inside a Suspense boundary. */
async function PageTitle({ searchParams }: { searchParams: PageProps<"/coming-soon">["searchParams"] }) {
  const { page } = await searchParams;
  return <>{(typeof page === "string" && PAGES[page]) || "This page"}</>;
}

/** Placeholder for pages outside this assessment's scope (links from the page and from emails). */
export default function ComingSoon({ searchParams }: PageProps<"/coming-soon">) {
  return (
    <main className="grid min-h-svh place-items-center bg-cream px-6 py-16 text-center">
      <div className="max-w-md">
        <Image src="/icons/logo-mark-blue.svg" alt="" width={62} height={61} className="mx-auto" />
        <p className="t-eyebrow mt-8 text-sand-deep">Coming soon</p>
        <h1 className="t-h2 mt-3">
          <Suspense fallback="This page">
            <PageTitle searchParams={searchParams} />
          </Suspense>
        </h1>
        <p className="t-body mt-4 text-black/70">
          This page belongs to the full Jumeirah American Clinic website and is not part of this demo.
        </p>
        <Link href="/#appointment" className="btn btn-sand mt-8">
          Book an appointment
        </Link>
        <p className="mt-4">
          <Link href="/" className="link-arrow text-black/70">
            Back to the home page
          </Link>
        </p>
      </div>
    </main>
  );
}
