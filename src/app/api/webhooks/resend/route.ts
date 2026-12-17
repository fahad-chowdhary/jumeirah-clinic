import { connectDb, isDuplicateKeyError } from "@/server/db";
import { resend } from "@/server/email/send";
import { env } from "@/server/env";
import { WebhookEvent } from "@/server/models/WebhookEvent";
import { handleReply } from "@/server/services/replies";

/**
 * POST /api/webhooks/resend: Resend calls this when an email arrives at our inbound address.
 *
 * 1. The signature is checked against RESEND_WEBHOOK_SECRET; anything unsigned is rejected.
 * 2. The event id is stored before processing. A repeated delivery of the same event finds the
 *    id already there and is acknowledged without being processed again.
 * 3. If processing fails, the stored id is removed and a 500 makes Resend retry later.
 */
export async function POST(request: Request) {
  const secret = env().RESEND_WEBHOOK_SECRET;
  if (!secret) return Response.json({ message: "Webhook secret not configured" }, { status: 503 });

  const payload = await request.text();
  const id = request.headers.get("svix-id");
  const timestamp = request.headers.get("svix-timestamp");
  const signature = request.headers.get("svix-signature");
  if (!id || !timestamp || !signature) return Response.json({ message: "Missing signature" }, { status: 401 });

  let event;
  try {
    event = resend().webhooks.verify({ payload, headers: { id, timestamp, signature }, webhookSecret: secret });
  } catch {
    return Response.json({ message: "Invalid signature" }, { status: 401 });
  }

  // Only inbound emails matter here; other event types are acknowledged and ignored.
  if (event.type !== "email.received") return Response.json({ ignored: event.type });

  await connectDb();
  try {
    await WebhookEvent.create({ _id: id, type: event.type });
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error;
    // Seen before. If an earlier attempt stalled for 2+ minutes, take it over; otherwise skip.
    const takeover = await WebhookEvent.findOneAndUpdate(
      { _id: id, status: "processing", receivedAt: { $lt: new Date(Date.now() - 2 * 60_000) } },
      { $set: { receivedAt: new Date() } },
    );
    if (!takeover) return Response.json({ duplicate: true });
  }

  try {
    const outcome = await handleReply({
      providerId: event.data.email_id,
      from: event.data.from,
      to: [...(event.data.to ?? []), ...(event.data.received_for ?? []), ...(event.data.cc ?? [])],
      subject: event.data.subject ?? "",
      receivedAt: new Date(event.data.created_at ?? event.created_at),
    });
    await WebhookEvent.updateOne({ _id: id }, { $set: { status: "done" } });
    return Response.json({ outcome });
  } catch (error) {
    await WebhookEvent.deleteOne({ _id: id });
    console.error("[webhooks/resend] Processing failed:", error instanceof Error ? error.message : error);
    return Response.json({ message: "Processing failed" }, { status: 500 });
  }
}
