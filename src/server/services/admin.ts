import "server-only";
import { isValidObjectId, type QueryFilter } from "mongoose";
import { isLocale, type Locale } from "@/i18n/config";
import { locationLabel, serviceTitle } from "@/i18n/messages";
import { formatSlot } from "@/lib/booking";
import { requireUser } from "../auth/session";
import { connectDb } from "../db";
import { activity, Lead, type LeadDocument } from "../models/Lead";
import { sendFollowUp } from "./followUp";
import { sendInitialEmail } from "./leads";
import { sendThankYou } from "./replies";

/**
 * Everything the dashboard reads or changes. Each exported function checks the session itself
 * (requireUser: admins and staff), so no page or action can reach lead data without signing in.
 */

export const FILTERS = {
  all: { label: "All leads", query: {} },
  awaiting: { label: "Follow-up pending", query: { "followUp.status": "pending" } },
  replied: { label: "Replied", query: { "reply.receivedAt": { $ne: null } } },
  followed_up: { label: "Follow-up sent", query: { "followUp.status": "sent" } },
  failed: {
    label: "Failed",
    query: { $or: [{ "emails.initial.status": "failed" }, { "followUp.status": "failed" }, { "emails.thankYou.status": "failed" }] },
  },
} satisfies Record<string, { label: string; query: QueryFilter<LeadDocument> }>;
export type FilterKey = keyof typeof FILTERS;
export const isFilterKey = (value: unknown): value is FilterKey => typeof value === "string" && value in FILTERS;

export type Stage =
  | { key: "failed"; label: string }
  | { key: "replied"; label: string }
  | { key: "followed_up"; label: string }
  | { key: "awaiting"; label: string; dueAt?: Date }
  | { key: "initial_sent"; label: string }
  | { key: "sending"; label: string };

type StageInput = Pick<LeadDocument, "emails" | "followUp" | "reply">;

/** The one status shown in the leads table, in order of what needs attention first. */
export function stageOf(lead: StageInput): Stage {
  const failed = [lead.emails?.initial?.status, lead.followUp?.status, lead.emails?.thankYou?.status].includes("failed");
  if (failed) return { key: "failed", label: "Failed" };
  if (lead.reply?.receivedAt) return { key: "replied", label: "Reply received" };
  if (lead.followUp?.status === "sent") return { key: "followed_up", label: "Follow-up sent" };
  if (lead.followUp?.status === "pending" || lead.followUp?.status === "sending")
    return { key: "awaiting", label: "Follow-up pending", dueAt: lead.followUp.dueAt ?? undefined };
  if (lead.emails?.initial?.status === "sent") return { key: "initial_sent", label: "Initial email sent" };
  return { key: "sending", label: "Sending" };
}

const PAGE_SIZE = 25;
const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export type LeadRow = {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  service: string;
  location: string;
  /** Language of the site the form was sent from. */
  locale: Locale;
  /** Preferred appointment, e.g. "Sun, 20 Dec 2026, 2:30 PM" (Dubai time). */
  preferred?: string;
  submissions: number;
  createdAt: Date;
  stage: Stage;
};

export async function listLeads({ filter, q, page }: { filter: FilterKey; q: string; page: number }) {
  await requireUser();
  await connectDb();

  const search = q.trim().slice(0, 100);
  const searchQuery: QueryFilter<LeadDocument> = search
    ? {
        $or: [
          { fullName: { $regex: escapeRegex(search), $options: "i" } },
          { email: { $regex: escapeRegex(search.toLowerCase()) } },
          { phone: { $regex: escapeRegex(search.replace(/\D/g, "") || search) } },
        ],
      }
    : {};
  const query = { $and: [FILTERS[filter].query, searchQuery] } as QueryFilter<LeadDocument>;

  const [rows, total, counts] = await Promise.all([
    Lead.find(query, { activity: 0 })
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    Lead.countDocuments(query),
    Promise.all(
      (Object.keys(FILTERS) as FilterKey[]).map(async (key) => [key, await Lead.countDocuments(FILTERS[key].query)] as const),
    ).then((entries) => Object.fromEntries(entries) as Record<FilterKey, number>),
  ]);

  const leads: LeadRow[] = rows.map((lead) => ({
    id: String(lead._id),
    fullName: lead.fullName,
    email: lead.email,
    phone: lead.phone,
    service: serviceTitle(lead.service),
    location: locationLabel(lead.location),
    locale: (isLocale(lead.locale) ? lead.locale : "en") as Locale,
    preferred: formatSlot(lead.preferredDate, lead.preferredTime),
    submissions: lead.submissions ?? 1,
    createdAt: lead.createdAt,
    stage: stageOf(lead),
  }));

  // "now" travels with the data so relative times ("due in 4 min") match the moment it was read.
  return { leads, total, counts, page, pageCount: Math.max(1, Math.ceil(total / PAGE_SIZE)), now: Date.now() };
}

export async function getLead(id: string) {
  await requireUser();
  if (!isValidObjectId(id)) return null;
  await connectDb();
  const lead = await Lead.findById(id).lean();
  if (!lead) return null;
  return {
    ...lead,
    id: String(lead._id),
    serviceLabel: serviceTitle(lead.service),
    locationLabel: locationLabel(lead.location),
    locale: (isLocale(lead.locale) ? lead.locale : "en") as Locale,
    preferred: formatSlot(lead.preferredDate, lead.preferredTime),
    replyMessages: [...(lead.replyMessages ?? [])].sort((a, b) => +new Date(b.receivedAt ?? 0) - +new Date(a.receivedAt ?? 0)),
    stage: stageOf(lead),
    activity: [...(lead.activity ?? [])].sort((a, b) => +new Date(b.at) - +new Date(a.at)),
    now: Date.now(),
  };
}
export type LeadDetail = NonNullable<Awaited<ReturnType<typeof getLead>>>;

export type RetryKind = "initial" | "followUp" | "thankYou";
const RETRY_LABEL: Record<RetryKind, string> = { initial: "brochure", followUp: "follow-up", thankYou: "thank-you" };

/**
 * Manual retry from the dashboard, for an email marked failed. The automatic retries stop after
 * three attempts; this reopens the email as pending so staff can try again once the cause is fixed. The same claim as the
 * automatic path is used, so a retry can never send an email that already went out.
 */
export async function retryEmail(id: string, kind: RetryKind): Promise<{ ok: boolean; message: string }> {
  const admin = await requireUser();
  if (!isValidObjectId(id)) return { ok: false, message: "Lead not found." };
  await connectDb();

  const path = kind === "followUp" ? "followUp" : `emails.${kind}`;
  const reopened = await Lead.findOneAndUpdate(
    { _id: id, [`${path}.status`]: "failed" },
    {
      $set: { [`${path}.status`]: "pending" },
      $push: { activity: activity("manual_retry", `${admin.name} retried the ${RETRY_LABEL[kind]} email`) },
    },
  );
  if (!reopened) return { ok: false, message: "That email is not in a failed state any more." };

  const sent =
    kind === "initial"
      ? await sendInitialEmail(id)
      : kind === "followUp"
        ? (await sendFollowUp(id)) === "sent"
        : await sendThankYou(id);
  return sent
    ? { ok: true, message: `The ${RETRY_LABEL[kind]} email was sent.` }
    : { ok: false, message: `The ${RETRY_LABEL[kind]} email failed again. The reason is in the history below.` };
}
