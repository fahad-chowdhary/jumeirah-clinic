import type { Metadata } from "next";
import { Suspense } from "react";
import { formatDateTime } from "@/components/admin/format";
import { Badge } from "@/components/admin/StatusBadge";
import { InviteForm, ManageMember } from "@/components/admin/TeamForms";
import { Avatar, Card, PageHeader } from "@/components/admin/ui";
import { ROLES } from "@/server/models/User";
import { listTeam } from "@/server/services/team";

export const metadata: Metadata = { title: "Team" };

export default function TeamPage() {
  return (
    <>
      <PageHeader eyebrow="Access" title="Team" description="Invite people to the dashboard and choose what they can do." />
      <Suspense fallback={<div aria-hidden="true" className="mt-8 h-96 animate-pulse rounded-[1.25rem] bg-white" />}>
        <Team />
      </Suspense>
    </>
  );
}

const STATUS = {
  active: { tone: "replied", label: "Active" },
  invited: { tone: "awaiting", label: "Invite sent" },
  deactivated: { tone: "neutral", label: "Deactivated" },
} as const;

async function Team() {
  // listTeam() checks that the signed-in user is an admin; staff are sent back to the leads list.
  const { members } = await listTeam();

  return (
    <div className="mt-8 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <Card title="Members" description={`${members.length} ${members.length === 1 ? "person" : "people"} can sign in or have been invited`}>
        <ul className="mt-4 divide-y divide-[#f0ebe3] border-t border-[#f0ebe3]">
          {members.map((member) => (
            <li key={member.id} data-email={member.email} className="px-6 py-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                <div className="flex min-w-0 flex-1 items-center gap-4">
                <Avatar name={member.name} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {member.name}
                    {member.isYou && <span className="rounded-full bg-cream px-2 py-0.5 text-xs font-medium text-sand-deeper">You</span>}
                  </p>
                  <p className="text-sm text-black/60 [overflow-wrap:anywhere]">
                    {member.email}
                    {member.username && <span className="text-black/45"> · @{member.username}</span>}
                  </p>
                  <p className="mt-0.5 text-xs text-black/50">
                    {member.lastLoginAt
                      ? `Last signed in ${formatDateTime(member.lastLoginAt)}`
                      : member.status === "invited" && member.invitedBy
                        ? `Invited by ${member.invitedBy}`
                        : "Never signed in"}
                  </p>
                </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 pl-14 sm:pl-0">
                  <span className="rounded-full border border-[#e2d9ce] px-2.5 py-1 text-xs font-semibold">{ROLES[member.role].label}</span>
                  <Badge tone={STATUS[member.status].tone}>{STATUS[member.status].label}</Badge>
                </div>
              </div>
              <ManageMember member={member} />
            </li>
          ))}
        </ul>
      </Card>

      <div className="space-y-5">
        <Card title="Invite someone" description="They get an email with a link to set their own password. You never see it.">
          <InviteForm />
        </Card>
        <Card title="Roles">
          <dl className="space-y-3 p-6 pt-3 text-sm">
            {(Object.keys(ROLES) as (keyof typeof ROLES)[]).map((key) => (
              <div key={key} className="rounded-2xl bg-ivory p-3.5">
                <dt className="font-semibold">{ROLES[key].label}</dt>
                <dd className="mt-0.5 text-black/60">{ROLES[key].description}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </div>
  );
}
