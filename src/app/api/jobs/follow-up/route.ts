import { isValidObjectId } from "mongoose";
import { FOLLOW_UP_PATH, verifyQStashRequest } from "@/server/qstash";
import { sendFollowUp } from "@/server/services/followUp";

/**
 * POST /api/jobs/follow-up: QStash calls this when a lead's follow-up is due.
 * Only signed QStash requests are accepted. A non-2xx answer makes QStash retry later.
 */
export async function POST(request: Request) {
  const body = await verifyQStashRequest(request, FOLLOW_UP_PATH);
  if (body === null) return Response.json({ message: "Invalid signature" }, { status: 401 });

  let leadId: unknown;
  try {
    leadId = (JSON.parse(body) as { leadId?: unknown }).leadId;
  } catch {
    return Response.json({ message: "Invalid body" }, { status: 400 });
  }
  if (typeof leadId !== "string" || !isValidObjectId(leadId)) {
    return Response.json({ message: "Invalid lead id" }, { status: 400 });
  }

  const outcome = await sendFollowUp(leadId);
  // "failed" and "not_due" ask QStash to try again; "sent" and "skipped" are final.
  const retry = outcome === "failed" || outcome === "not_due";
  return Response.json({ outcome }, { status: retry ? 503 : 200 });
}
