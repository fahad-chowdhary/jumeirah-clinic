import { ArrowRight, LayoutTemplate } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { formatDateTime } from "@/components/admin/format";
import { Badge } from "@/components/admin/StatusBadge";
import { PageHeader } from "@/components/admin/ui";
import { SECTION_KEYS, SECTIONS } from "@/lib/siteContent";
import { requireAdmin } from "@/server/auth/session";
import { getSectionForEdit } from "@/server/content";

export const metadata: Metadata = { title: "Website content" };

export default function ContentPage() {
  return (
    <>
      <PageHeader
        eyebrow="Landing page"
        title="Website content"
        description="Edit the headings and cards of the landing page sections that share the card layout. Changes go live as soon as you save."
      />
      <Suspense fallback={<div aria-hidden="true" className="mt-8 h-72 animate-pulse rounded-[1.25rem] bg-white" />}>
        <Sections />
      </Suspense>
    </>
  );
}

async function Sections() {
  await requireAdmin();
  const sections = await Promise.all(SECTION_KEYS.map(async (key) => ({ def: SECTIONS[key], ...(await getSectionForEdit(key)) })));

  return (
    <ul className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {sections.map(({ def, content, edited, updatedBy, updatedAt }) => {
        const visible = content.items.filter((item) => item.visible);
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
      <li className="flex flex-col items-center justify-center rounded-[1.25rem] border border-dashed border-[#d9cfc2] p-6 text-center text-sm text-black/55">
        <LayoutTemplate aria-hidden="true" className="size-5 text-sand-deep" />
        <p className="mt-2 max-w-60">Other sections (hero, welcome, how we care) keep the content from the design.</p>
      </li>
    </ul>
  );
}
