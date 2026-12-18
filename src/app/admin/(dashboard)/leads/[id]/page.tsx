import { ArrowLeft, Mail, MessageSquareReply, Phone } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { formatFullDateTime, formatPhone, relativeTime } from "@/components/admin/format";
import { RetryButton } from "@/components/admin/RetryButton";
import { EmailStateBadge, StageBadge } from "@/components/admin/StatusBadge";
import { Avatar, Card } from "@/components/admin/ui";
import { getLead, type LeadDetail, type RetryKind } from "@/server/services/admin";

export const metadata: Metadata = { title: "Lead" };

export default function LeadPage({ params }: PageProps<"/admin/leads/[id]">) {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <Link href="/admin" className="inline-flex items-center gap-2 rounded-full py-2 text-sm font-medium text-black/65 hover:text-sand-deep">
          <ArrowLeft aria-hidden="true" className="size-4" /> All leads
        </Link>
        <AutoRefresh />
      </div>
      <Suspense fallback={<div aria-hidden="true" className="mt-6 h-[36rem] animate-pulse rounded-[1.25rem] bg-white" />}>
        <Lead params={params} />
      </Suspense>
    </>
  );
}

const ACTIVITY_LABELS: Record<string, string> = {
  lead_created: "Lead created",
  duplicate_submission: "Submitted again",
  initial_email_sent: "Brochure email sent",
  initial_email_failed: "Brochure email failed",
  follow_up_scheduled: "Follow-up scheduled",
  follow_up_schedule_failed: "Scheduling problem",
  follow_up_sent: "Follow-up email sent",
  follow_up_failed: "Follow-up email failed",
  follow_up_cancelled: "Follow-up cancelled",
  reply_received: "Reply received",
  thank_you_sent: "Thank-you email sent",
  thank_you_failed: "Thank-you email failed",
  email_interrupted: "Sending interrupted",
  manual_retry: "Manual retry",
};

const dotColour = (type: string) =>
  type.endsWith("failed") || type === "email_interrupted" || type === "follow_up_schedule_failed"
    ? "bg-error"
    : type === "reply_received" || type.endsWith("_sent")
      ? "bg-success"
      : type === "follow_up_cancelled" || type === "duplicate_submission"
        ? "bg-black/35"
        : "bg-blue";

async function Lead({ params }: { params: PageProps<"/admin/leads/[id]">["params"] }) {
  const { id } = await params;
  const lead = await getLead(id);
  if (!lead) notFound();
  const now = lead.now;

  return (
    <>
      <div className="admin-card mt-5 flex flex-wrap items-center gap-x-5 gap-y-4 p-5 sm:p-6">
        <Avatar name={lead.fullName} size="lg" />
        <div className="min-w-0 flex-1 basis-48">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className="font-heading text-[1.875rem] font-medium leading-tight tracking-[-0.01em]">{lead.fullName}</h1>
            <StageBadge stage={lead.stage} />
          </div>
          <p className="mt-1 text-sm text-black/60">
            Submitted {formatFullDateTime(lead.createdAt)}
            {(lead.submissions ?? 1) > 1 && ` · submitted ${lead.submissions} times`}
          </p>
        </div>
        <div className="grid basis-full grid-cols-2 gap-2 sm:flex sm:basis-auto">
          <a href={`mailto:${lead.email}`} className="btn btn-outline btn-sm">
            <Mail aria-hidden="true" className="size-4" /> Email
          </a>
          <a href={`tel:+971${lead.phone}`} className="btn btn-sand btn-sm">
            <Phone aria-hidden="true" className="size-4" /> Call
          </a>
        </div>
      </div>

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="space-y-5">
          <Details lead={lead} />
          <Replies lead={lead} />
          <EmailJourney lead={lead} now={now} />
        </div>

        <Card id="history" title="Activity history" description="Newest first · times in Dubai (GST)">
          <ol className="space-y-5 p-6">
            {lead.activity.map((entry, index) => (
              <li key={`${entry.type}-${index}`} className="relative pl-6">
                {index < lead.activity.length - 1 && (
                  <span aria-hidden="true" className="absolute left-[5px] top-4 h-[calc(100%+0.5rem)] w-px bg-black/10" />
                )}
                <span aria-hidden="true" className={`absolute left-0 top-1.5 size-[11px] rounded-full ring-4 ring-white ${dotColour(entry.type)}`} />
                <p className="text-sm font-semibold">{ACTIVITY_LABELS[entry.type] ?? entry.type}</p>
                {entry.detail && entry.detail !== ACTIVITY_LABELS[entry.type] && (
                  <p className="mt-0.5 break-words text-sm text-black/70">{entry.detail}</p>
                )}
                <time dateTime={new Date(entry.at).toISOString()} className="mt-0.5 block text-xs text-black/55">
                  {formatFullDateTime(entry.at)}
                </time>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </>
  );
}

function Details({ lead }: { lead: LeadDetail }) {
  const rows = [
    { label: "Service", value: lead.serviceLabel },
    { label: "Preferred location", value: lead.locationLabel },
    { label: "Preferred appointment", value: lead.preferred ? `${lead.preferred} (Dubai time)` : "Not asked (older lead)" },
    { label: "Website language", value: lead.locale === "ar" ? "Arabic (emails in Arabic)" : "English" },
    { label: "Consent to contact", value: lead.consent?.given ? `Given ${formatFullDateTime(lead.consent.at)}` : "No" },
  ];
  return (
    <Card id="details" title="Contact details">
      <div className="p-6 pt-4">
      <dl className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-black/50">Email</dt>
          <dd className="mt-1 text-sm [overflow-wrap:anywhere]">{lead.email}</dd>
        </div>
        <div>
          <dt className="text-xs font-medium uppercase tracking-wide text-black/50">Phone</dt>
          <dd className="mt-1 text-sm">{formatPhone(lead.phone)}</dd>
        </div>
        {rows.map((row) => (
          <div key={row.label}>
            <dt className="text-xs font-medium uppercase tracking-wide text-black/50">{row.label}</dt>
            <dd className="mt-1 text-sm">{row.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-5 rounded-2xl bg-ivory p-4">
        <h3 className="text-xs font-medium uppercase tracking-wide text-black/50">Message</h3>
        <p className="mt-1 whitespace-pre-line break-words text-sm">{lead.message || <span className="text-black/55">No message</span>}</p>
      </div>
      </div>
    </Card>
  );
}

/** What the person wrote back to our emails, newest first. */
function Replies({ lead }: { lead: LeadDetail }) {
  const messages = lead.replyMessages;
  if (!lead.reply?.receivedAt && messages.length === 0) return null;
  return (
    <Card
      id="replies"
      title="Replies"
      description={`What ${lead.fullName.split(/\s+/)[0]} wrote back by email, newest first, without the quoted earlier emails`}
    >
      {messages.length === 0 ? (
        // Replies recorded before their text was stored.
        <p className="px-6 pb-6 text-sm text-black/65">The reply was recorded, but its text was not saved.</p>
      ) : (
        <ul className="space-y-3 px-6 pb-6">
          {messages.map((message, index) => (
            <li key={message.providerId ?? index} className="rounded-2xl bg-ivory p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-xs text-black/55">
                <span className="min-w-0 font-medium text-black/70 [overflow-wrap:anywhere]">{message.subject || "(no subject)"}</span>
                {message.receivedAt && <time dateTime={new Date(message.receivedAt).toISOString()}>{formatFullDateTime(message.receivedAt)}</time>}
              </div>
              {message.text ? (
                // dir="auto": an Arabic reply reads right to left.
                <p dir="auto" className="mt-2 whitespace-pre-line break-words text-sm">
                  {message.text}
                </p>
              ) : (
                <p className="mt-2 text-sm text-black/60">
                  The text could not be read. Reading replies needs a Resend API key with full access (<code className="rounded bg-black/5 px-1">RESEND_INBOUND_API_KEY</code>).
                  The reply itself was recorded.
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

type JourneyRow = {
  kind: RetryKind;
  name: string;
  status?: string | null;
  attempts?: number | null;
  when?: string;
  error?: string | null;
};

function EmailJourney({ lead, now }: { lead: LeadDetail; now: number }) {
  const { initial, thankYou } = lead.emails ?? {};
  const followUp = lead.followUp;

  const followUpWhen =
    followUp?.status === "sent"
      ? `Sent ${formatFullDateTime(followUp.sentAt)}`
      : followUp?.status === "pending" && followUp.dueAt
        ? `Due ${formatFullDateTime(followUp.dueAt)} (${relativeTime(followUp.dueAt, now)})`
        : followUp?.status === "cancelled"
          ? "Not needed: the lead replied first"
          : undefined;

  const rows: JourneyRow[] = [
    {
      kind: "initial",
      name: "Brochure email",
      status: initial?.status,
      attempts: initial?.attempts,
      when: initial?.sentAt ? `Sent ${formatFullDateTime(initial.sentAt)}` : undefined,
      error: initial?.status === "failed" ? initial.lastError : null,
    },
    {
      kind: "followUp",
      name: "Follow-up email",
      status: followUp?.status,
      attempts: followUp?.attempts,
      when: followUpWhen,
      error: followUp?.status === "failed" ? followUp.lastError : null,
    },
    {
      kind: "thankYou",
      name: "Thank-you email",
      status: thankYou?.status,
      attempts: thankYou?.attempts,
      when: thankYou?.sentAt ? `Sent ${formatFullDateTime(thankYou.sentAt)}` : lead.reply?.receivedAt ? undefined : "Sent when the lead replies",
      error: thankYou?.status === "failed" ? thankYou.lastError : null,
    },
  ];

  return (
    <Card id="journey" title="Email journey">
      <div className="px-6 pb-2">

      {lead.reply?.receivedAt ? (
        <div className="mt-4 flex gap-3 rounded-2xl bg-[#e7f3ec] p-4 text-sm">
          <MessageSquareReply aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-success" />
          <div>
            <p className="font-semibold text-success">Replied {formatFullDateTime(lead.reply.receivedAt)}</p>
            <p className="mt-0.5 break-words text-black/75">“{lead.reply.subject}” from {lead.reply.from}</p>
            {(lead.replies ?? 0) > 1 && <p className="mt-0.5 text-black/60">{lead.replies} replies in total</p>}
          </div>
        </div>
      ) : (
        <p className="mt-2 text-sm text-black/65">No reply yet.</p>
      )}

      <ul className="mt-4 divide-y divide-[#f0ebe3]">
        {rows.map((row) => (
          <li key={row.kind} className="flex flex-wrap items-start justify-between gap-3 py-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-semibold">{row.name}</p>
                <EmailStateBadge status={row.status} />
              </div>
              {row.when && <p className="mt-1 text-sm text-black/65">{row.when}</p>}
              {(row.attempts ?? 0) > 1 && <p className="mt-0.5 text-xs text-black/55">{row.attempts} attempts</p>}
              {row.error && <p className="mt-1 break-words text-sm text-error">{row.error}</p>}
            </div>
            <RetryButton leadId={lead.id} kind={row.kind} label="Retry now" failed={row.status === "failed"} />
          </li>
        ))}
      </ul>
      </div>
    </Card>
  );
}
