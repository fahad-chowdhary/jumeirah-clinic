import "server-only";
import { Client, Receiver } from "@upstash/qstash";
import { appUrl, env } from "./env";

/**
 * QStash holds the 30-minute timer outside our app. The message is stored by Upstash, so the
 * follow-up still fires after a redeploy or server restart; nothing waits in our memory.
 */
let client: Client | undefined;
const qstash = () => (client ??= new Client({ baseUrl: env().QSTASH_URL, token: env().QSTASH_TOKEN }));

export const FOLLOW_UP_PATH = "/api/jobs/follow-up";
export const SWEEP_PATH = "/api/jobs/sweep";

/** Asks QStash to call the follow-up endpoint at dueAt. Returns the QStash message id. */
export async function scheduleFollowUpMessage(leadId: string, dueAt: Date): Promise<string> {
  const result = await qstash().publishJSON({
    url: `${appUrl()}${FOLLOW_UP_PATH}`,
    body: { leadId },
    notBefore: Math.ceil(dueAt.getTime() / 1000),
    // Scheduling the same lead twice (for example a retried request) creates only one message.
    deduplicationId: `follow-up-${leadId}`,
    retries: 3,
    label: "follow-up",
  });
  return result.messageId;
}

/** Removes a scheduled follow-up that is no longer needed. Best effort: the endpoint re-checks anyway. */
export async function cancelScheduledMessage(messageId: string): Promise<void> {
  await qstash().messages.delete(messageId);
}


let receiver: Receiver | undefined;

/**
 * Checks that a request really came from QStash and was meant for this endpoint.
 * Returns the raw body when valid, or null.
 */
export async function verifyQStashRequest(request: Request, path: string): Promise<string | null> {
  const signature = request.headers.get("upstash-signature");
  if (!signature) return null;
  const body = await request.text();
  receiver ??= new Receiver({
    currentSigningKey: env().QSTASH_CURRENT_SIGNING_KEY,
    nextSigningKey: env().QSTASH_NEXT_SIGNING_KEY,
  });
  try {
    await receiver.verify({ signature, body, url: `${appUrl()}${path}` });
    return body;
  } catch {
    return null;
  }
}
