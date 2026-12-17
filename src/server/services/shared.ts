import "server-only";
import { env } from "../env";

export const firstNameOf = (fullName: string) => fullName.trim().split(/\s+/)[0];

export const labelOf = (options: readonly { value: string; label: string }[], value: string) =>
  options.find((o) => o.value === value)?.label ?? value;

export const REPLY_PREFIX = "reply-";

/** Reply-To address that identifies the lead, e.g. reply-3f9a…@xxxx.resend.app. */
export function replyAddress(replyToken: string): string | undefined {
  const domain = env().INBOUND_DOMAIN;
  return domain ? `${REPLY_PREFIX}${replyToken}@${domain}` : undefined;
}

/** Pulls the bare address out of "Name <name@example.com>" and lower-cases it. */
export function bareAddress(value: string): string {
  const match = value.match(/<([^>]+)>/);
  return (match ? match[1] : value).trim().toLowerCase();
}
