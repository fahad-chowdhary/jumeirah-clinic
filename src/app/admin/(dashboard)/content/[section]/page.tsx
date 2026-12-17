import { ArrowLeft, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContentEditor } from "@/components/admin/ContentEditor";
import { formatFullDateTime } from "@/components/admin/format";
import { PageHeader } from "@/components/admin/ui";
import { isSectionKey, SECTIONS } from "@/lib/siteContent";
import { requireAdmin } from "@/server/auth/session";
import { getSectionForEdit } from "@/server/content";
import { listMedia, uploadsEnabled } from "@/server/media";

export const metadata: Metadata = { title: "Edit section" };

export default function EditSectionPage({ params }: PageProps<"/admin/content/[section]">) {
  return (
    <>
      <Link href="/admin/content" className="inline-flex items-center gap-2 rounded-full py-2 text-sm font-medium text-black/65 hover:text-sand-deep">
        <ArrowLeft aria-hidden="true" className="size-4" /> Website content
      </Link>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-[40rem] animate-pulse rounded-[1.25rem] bg-white" />}>
        <Editor params={params} />
      </Suspense>
    </>
  );
}

async function Editor({ params }: { params: PageProps<"/admin/content/[section]">["params"] }) {
  await requireAdmin();
  const { section } = await params;
  if (!isSectionKey(section)) notFound();
  const def = SECTIONS[section];
  const [{ content, edited, updatedBy, updatedAt }, media] = await Promise.all([getSectionForEdit(section), listMedia()]);

  return (
    <>
      <div className="mt-3">
        <PageHeader
          eyebrow="Website content"
          title={def.label}
          description={updatedBy && updatedAt ? `Last saved by ${updatedBy}, ${formatFullDateTime(updatedAt)}` : "Showing the original content from the design."}
          actions={
            <a href={`/#${section}`} target="_blank" rel="noreferrer" className="btn btn-outline btn-sm">
              <ExternalLink aria-hidden="true" className="size-4" /> View on website
            </a>
          }
        />
      </div>
      <ContentEditor sectionKey={section} initial={content} edited={edited} uploads={media.map(({ id, src, label }) => ({ id, src, label }))} uploadsEnabled={uploadsEnabled()} />
    </>
  );
}
