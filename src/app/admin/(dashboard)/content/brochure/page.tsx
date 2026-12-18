import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrochureManager } from "@/components/admin/BrochureManager";
import { formatFullDateTime } from "@/components/admin/format";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/server/auth/session";
import { type BrochureInfo, getBrochures } from "@/server/brochure";
import { uploadsEnabled } from "@/server/media";

export const metadata: Metadata = { title: "Brochure" };

export default function BrochurePage() {
  return (
    <>
      <Link href="/admin/content" className="inline-flex items-center gap-2 rounded-full py-2 text-sm font-medium text-black/65 hover:text-sand-deep">
        <ArrowLeft aria-hidden="true" className="size-4" /> Website content
      </Link>
      <div className="mt-3">
        <PageHeader
          eyebrow="Website content"
          title="Brochure"
          description="The PDF sent in the brochure email and linked from the website's header, footer and search. Each language has its own."
        />
      </div>
      <Suspense fallback={<div aria-hidden="true" className="mt-8 h-[32rem] animate-pulse rounded-[1.25rem] bg-white" />}>
        <Manager />
      </Suspense>
    </>
  );
}

const describe = (brochure: BrochureInfo, language: string) =>
  brochure.custom
    ? { custom: true, name: brochure.filename, size: brochure.size, detail: `Uploaded by ${brochure.uploadedBy}, ${formatFullDateTime(brochure.uploadedAt)}` }
    : { custom: false, name: `Jumeirah American Clinic brochure (${language})`, detail: "The default brochure, designed for the website (4 pages)" };

async function Manager() {
  await requireAdmin();
  const brochures = await getBrochures();
  return (
    <BrochureManager
      current={{ en: describe(brochures.en, "English"), ar: describe(brochures.ar, "Arabic") }}
      uploadsEnabled={uploadsEnabled()}
    />
  );
}
