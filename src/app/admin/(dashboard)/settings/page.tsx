import { History } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { formatFullDateTime } from "@/components/admin/format";
import { FollowUpDelayForm } from "@/components/admin/SettingsForm";
import { Card, EmptyState, PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/server/auth/session";
import { getSettingsWithHistory, SETTING_DEFAULTS } from "@/server/settings";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <>
      <PageHeader eyebrow="Global options" title="Settings" description="Options that apply to the whole website and email workflow. Changes apply at once, without a redeploy." />
      <Suspense fallback={<div aria-hidden="true" className="mt-8 h-80 animate-pulse rounded-[1.25rem] bg-white" />}>
        <Settings />
      </Suspense>
    </>
  );
}

const FIELD_LABELS: Record<string, string> = { followUpDelayMinutes: "Follow-up delay", brochure: "Brochure" };
const describe = (field: string, value: unknown) => (field === "followUpDelayMinutes" ? `${value} min` : String(value));

async function Settings() {
  await requireAdmin();
  const settings = await getSettingsWithHistory();

  return (
    <div className="mt-8 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Card title="Email workflow" description="When the follow-up email goes to leads who haven't replied to the brochure email.">
        <FollowUpDelayForm
          value={settings.followUpDelayMinutes}
          defaultValue={SETTING_DEFAULTS.followUpDelayMinutes}
          lastChange={settings.updatedBy && settings.updatedAt ? `Last changed by ${settings.updatedBy}, ${formatFullDateTime(settings.updatedAt)}` : undefined}
        />
      </Card>

      <Card title="Change history" description="The latest 10 changes">
        {settings.history.length === 0 ? (
          <EmptyState icon={History} title="No changes yet">
            Default values are in use.
          </EmptyState>
        ) : (
          <ol className="space-y-3 p-6 pt-4">
            {settings.history.map((change, index) => (
              <li key={index} className="rounded-2xl bg-ivory p-3.5 text-sm">
                <p className="font-semibold">{FIELD_LABELS[change.field] ?? change.field}</p>
                <p className="mt-0.5 text-black/70">
                  {describe(change.field, change.from)} → {describe(change.field, change.to)}
                </p>
                <p className="mt-1 text-xs text-black/50">
                  {change.by} · {formatFullDateTime(change.at)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}
