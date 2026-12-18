import { AlertTriangle, ChevronLeft, ChevronRight, Clock, Inbox, MessageSquareReply, Search, SearchX, Users } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { formatDateTime, formatPhone, relativeTime } from "@/components/admin/format";
import { StageBadge } from "@/components/admin/StatusBadge";
import { Avatar, EmptyState, PageHeader } from "@/components/admin/ui";
import { FILTERS, type FilterKey, isFilterKey, listLeads } from "@/server/services/admin";

export default function LeadsPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <PageHeader
        eyebrow="Appointment requests"
        title="Leads"
        description="Every request from the website and where it is in the email journey."
        actions={<AutoRefresh />}
      />
      <Suspense fallback={<LeadsSkeleton />}>
        <Leads searchParams={searchParams} />
      </Suspense>
    </>
  );
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

function hrefFor(filter: FilterKey, q: string, page = 1) {
  const params = new URLSearchParams();
  if (filter !== "all") params.set("filter", filter);
  if (q) params.set("q", q);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin?${query}` : "/admin";
}

async function Leads({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  const params = await searchParams;
  const filterParam = first(params.filter);
  const filter: FilterKey = isFilterKey(filterParam) ? filterParam : "all";
  const q = (first(params.q) ?? "").slice(0, 100);
  const page = Math.max(1, Number.parseInt(first(params.page) ?? "1", 10) || 1);

  const { leads, total, counts, pageCount, now } = await listLeads({ filter, q, page });
  const replyRate = counts.all ? Math.round((counts.replied / counts.all) * 100) : 0;

  return (
    <>
      {/* Summary: each card is also a shortcut to its filter */}
      <ul className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[
          { key: "all", label: "Total leads", value: counts.all, note: "All time", icon: Users, tone: "bg-cream text-sand-deep" },
          { key: "replied", label: "Replied", value: counts.replied, note: `${replyRate}% reply rate`, icon: MessageSquareReply, tone: "bg-[#e7f3ec] text-success" },
          { key: "awaiting", label: "Follow-up pending", value: counts.awaiting, note: "Waiting for a reply", icon: Clock, tone: "bg-[#fdf3e1] text-[#8a4b08]" },
          {
            key: "failed",
            label: "Failed",
            value: counts.failed,
            note: counts.failed ? "Needs attention" : "Nothing to fix",
            icon: AlertTriangle,
            tone: counts.failed ? "bg-[#fdecea] text-error" : "bg-black/5 text-black/45",
          },
        ].map((card) => {
          const Icon = card.icon;
          const active = filter === card.key;
          return (
            <li key={card.key}>
              <Link
                href={hrefFor(card.key as FilterKey, q)}
                aria-current={active ? "true" : undefined}
                className={`admin-card flex h-full flex-col p-4 transition-[box-shadow,border-color] hover:border-sand/60 sm:p-5 ${active ? "border-sand-deep ring-1 ring-sand-deep" : ""}`}
              >
                <span className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-black/65">{card.label}</span>
                  <span className={`grid size-9 place-items-center rounded-full ${card.tone}`}>
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                </span>
                <span className={`mt-2 font-heading text-[2rem] font-medium leading-none ${card.key === "failed" && card.value ? "text-error" : ""}`}>{card.value}</span>
                <span className="mt-2 text-xs text-black/55">{card.note}</span>
              </Link>
            </li>
          );
        })}
      </ul>

      {/* Filters and search */}
      <section aria-label="Leads" className="admin-card mt-6 overflow-hidden">
      <div className="flex flex-col gap-3 border-b border-[#ece6dc] p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
        <nav aria-label="Filter leads" className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <ul className="flex w-max gap-1 rounded-full bg-cream p-1">
            {(Object.keys(FILTERS) as FilterKey[]).map((key) => {
              const active = key === filter;
              return (
                <li key={key}>
                  <Link
                    href={hrefFor(key, q)}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2 whitespace-nowrap rounded-full px-3.5 py-2 text-sm font-medium transition-colors ${
                      active ? "bg-white text-ink shadow-sm" : "text-black/65 hover:text-ink"
                    }`}
                  >
                    {FILTERS[key].label}
                    <span className={`rounded-full px-1.5 text-xs ${active ? "bg-sand-deep text-white" : "bg-black/5"}`}>{counts[key]}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <form action="/admin" role="search" className="flex h-11 items-center gap-2 rounded-full border border-[#ece6dc] bg-ivory px-4 transition-colors has-[input:focus]:border-blue has-[input:focus]:bg-white xl:w-80">
          {filter !== "all" && <input type="hidden" name="filter" value={filter} />}
          <Search aria-hidden="true" className="size-4 shrink-0 text-black/50" />
          <label htmlFor="lead-search" className="sr-only">
            Search leads
          </label>
          <input
            id="lead-search"
            name="q"
            type="search"
            defaultValue={q}
            placeholder="Search name, email or phone"
            className="h-full w-full bg-transparent text-sm focus:outline-none"
          />
        </form>
      </div>

      {/* Results */}
        {leads.length === 0 ? (
          q ? (
            <EmptyState icon={SearchX} title={`No leads match “${q}”`}>Try a name, an email address or part of a phone number.</EmptyState>
          ) : filter === "all" ? (
            <EmptyState icon={Inbox} title="No leads yet">New form submissions from the website will appear here.</EmptyState>
          ) : (
            <EmptyState icon={Inbox} title="No leads in this view" />
          )
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="hidden border-b border-[#ece6dc] bg-ivory text-xs uppercase tracking-wide text-black/50 md:table-header-group">
              <tr>
                <th scope="col" className="px-5 py-3 font-semibold">Lead</th>
                <th scope="col" className="px-5 py-3 font-semibold">Phone</th>
                <th scope="col" className="px-5 py-3 font-semibold">Service</th>
                <th scope="col" className="px-5 py-3 font-semibold">Submitted</th>
                <th scope="col" className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f0ebe3]">
              {leads.map((lead) => (
                <tr key={lead.id} className="relative grid grid-cols-1 gap-y-1 px-5 py-4 transition-colors hover:bg-ivory md:table-row md:p-0">
                  <td className="md:px-5 md:py-4">
                    <div className="flex items-center gap-3">
                      <Avatar name={lead.fullName} />
                      <div className="min-w-0">
                        <Link href={`/admin/leads/${lead.id}`} className="font-semibold after:absolute after:inset-0 hover:text-sand-deep">
                          {lead.fullName}
                        </Link>
                        {lead.locale === "ar" && (
                          <span title="Sent from the Arabic site; emails go out in Arabic" className="ms-2 rounded bg-cream px-1.5 py-0.5 align-middle text-[0.6875rem] font-semibold text-sand-deeper">
                            AR
                          </span>
                        )}
                        <span className="block text-black/60 [overflow-wrap:anywhere]">{lead.email}</span>
                        {lead.submissions > 1 && <span className="mt-0.5 block text-xs text-black/55">Submitted {lead.submissions} times</span>}
                      </div>
                    </div>
                  </td>
                  <td className="whitespace-nowrap text-black/70 md:px-5 md:py-4">{formatPhone(lead.phone)}</td>
                  <td className="text-black/70 md:px-5 md:py-4">
                    {lead.service}
                    <span className="block text-xs text-black/55">{lead.location}</span>
                    {lead.preferred && <span className="block text-xs font-medium text-sand-deeper">Wants {lead.preferred}</span>}
                  </td>
                  <td className="whitespace-nowrap text-black/70 md:px-5 md:py-4">
                    {formatDateTime(lead.createdAt)}
                    <span className="block text-xs text-black/55">{relativeTime(lead.createdAt, now)}</span>
                  </td>
                  <td className="order-first mb-1 md:order-none md:mb-0 md:px-5 md:py-4">
                    <StageBadge stage={lead.stage} />
                    {lead.stage.key === "awaiting" && lead.stage.dueAt && (
                      <span className="mt-1 block text-xs text-black/55">Due {relativeTime(lead.stage.dueAt, now)}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {pageCount > 1 && (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
          <span className="text-black/60">
            Page {page} of {pageCount} · {total} leads
          </span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={hrefFor(filter, q, page - 1)} className="btn btn-outline btn-sm">
                <ChevronLeft aria-hidden="true" className="size-4" /> Previous
              </Link>
            )}
            {page < pageCount && (
              <Link href={hrefFor(filter, q, page + 1)} className="btn btn-outline btn-sm">
                Next <ChevronRight aria-hidden="true" className="size-4" />
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}

function LeadsSkeleton() {
  return (
    <div aria-hidden="true" className="mt-8 animate-pulse space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[8.25rem] rounded-[1.25rem] bg-white" />
        ))}
      </div>
      <div className="h-[28rem] rounded-[1.25rem] bg-white" />
    </div>
  );
}
