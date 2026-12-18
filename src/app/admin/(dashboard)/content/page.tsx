import { ArrowRight, FileText, LayoutTemplate } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { formatDateTime } from "@/components/admin/format";
import { Badge } from "@/components/admin/StatusBadge";
import { PageHeader } from "@/components/admin/ui";
import { missingArabic, SECTION_KEYS, SECTIONS } from "@/lib/siteContent";
import { requireAdmin } from "@/server/auth/session";
import { getBrochures } from "@/server/brochure";
import { getSectionForEdit } from "@/server/content";

export const metadata: Metadata = { title: "Website content" };

export default function ContentPage() {
  return (
    <>
      <PageHeader
        eyebrow="Landing page"
        title="Website content"
        description="Edit the landing page sections that share the card layout, and the clinic brochure. Changes go live as soon as you save."
      />
      <Suspense fallback={<div aria-hidden="true" className="mt-8 h-72 animate-pulse rounded-[1.25rem] bg-white" />}>
        <Sections />
      </Suspense>
    </>
  );
}

async function Sections() {
  await requireAdmin();
  const [sections, brochures] = await Promise.all([
    Promise.all(SECTION_KEYS.map(async (key) => ({ def: SECTIONS[key], ...(await getSectionForEdit(key)) }))),
    getBrochures(),
  ]);
  const uploadedCount = Object.values(brochures).filter((b) => b.custom).length;

  return (
    <ul className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {sections.map(({ def, content, edited, updatedBy, updatedAt }) => {
        const visible = content.items.filter((item) => item.visible);
        const missing = missingArabic(def, content).total;
        return (
          <li key={def.key}>
            <Link href={`/admin/content/${def.key}`} className="admin-card group flex h-full flex-col overflow-hidden transition-[border-color,transform] hover:-translate-y-0.5 hover:border-sand/60">
              <div className="flex gap-1.5 bg-ivory p-4">
                {visible.slice(0, 3).map((item) => (
                  <span key={item.id} className="relative aspect-[4/3] flex-1 overflow-hidden rounded-lg bg-cream">
                    <Image src={item.image} alt="" fill sizes="120px" className="object-cover" />
                  </span>
                ))}
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-heading text-lg font-bold">{def.label}</h2>
                  <Badge tone={edited ? "initial_sent" : "neutral"}>{edited ? "Edited" : "Original"}</Badge>
                </div>
                <p className="mt-1 text-sm text-black/60">{def.description}</p>
                <p className="mt-3 text-sm">
                  <span className="font-semibold">{content.items.length}</span> {def.itemLabel}s ·{" "}
                  <span className="font-semibold">{visible.length}</span> visible
                </p>
                <p className="mt-1.5 text-xs">
                  {missing ? (
                    <span className="font-medium text-[#8a4b08]">Arabic: {missing} field{missing === 1 ? "" : "s"} missing (English shown)</span>
                  ) : (
                    <span className="text-success">English and Arabic complete</span>
                  )}
                </p>
                <p className="mt-1 text-xs text-black/50">
                  {updatedBy && updatedAt ? `Last saved by ${updatedBy}, ${formatDateTime(updatedAt)}` : "As designed in Figma"}
                </p>
                <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-sand-deep">
                  Edit section <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </Link>
          </li>
        );
      })}
      <li>
        <Link href="/admin/content/brochure" className="admin-card group flex h-full flex-col overflow-hidden transition-[border-color,transform] hover:-translate-y-0.5 hover:border-sand/60">
          <div className="grid h-[7.4rem] place-items-center bg-ivory">
            <span className="grid size-14 place-items-center rounded-2xl bg-white text-error shadow-sm">
              <FileText aria-hidden="true" className="size-7" />
            </span>
          </div>
          <div className="flex flex-1 flex-col p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-heading text-lg font-bold">Brochure</h2>
              <Badge tone={uploadedCount ? "initial_sent" : "neutral"}>{uploadedCount ? "Uploaded" : "Default"}</Badge>
            </div>
            <p className="mt-1 text-sm text-black/60">The PDF in the brochure email and the website&rsquo;s brochure links, in English and Arabic.</p>
            <ul className="mt-3 space-y-1 text-sm">
              {(["en", "ar"] as const).map((locale) => {
                const brochure = brochures[locale];
                return (
                  <li key={locale} className="flex gap-2">
                    <span className="w-14 shrink-0 font-semibold">{locale === "en" ? "English" : "Arabic"}</span>
                    <span className="min-w-0 text-black/70 [overflow-wrap:anywhere]">
                      {brochure.custom ? `${brochure.filename} · ${formatDateTime(brochure.uploadedAt)}` : "Designed 4-page brochure"}
                    </span>
                  </li>
                );
              })}
            </ul>
            <span className="mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-semibold text-sand-deep">
              Manage brochure <ArrowRight aria-hidden="true" className="size-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </div>
        </Link>
      </li>
      <li className="flex flex-col items-center justify-center rounded-[1.25rem] border border-dashed border-[#d9cfc2] p-6 text-center text-sm text-black/55">
        <LayoutTemplate aria-hidden="true" className="size-5 text-sand-deep" />
        <p className="mt-2 max-w-60">Other sections (hero, welcome, how we care) keep the content from the design.</p>
      </li>
    </ul>
  );
}
