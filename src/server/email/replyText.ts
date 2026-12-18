import "server-only";
import { Resend } from "resend";
import { env } from "../env";

/**
 * Reads what a person wrote in their reply.
 *
 * Resend's inbound webhook only carries the envelope (sender, subject, id). The text is fetched
 * with the email's id from Resend's "received emails" API, which needs an API key with full
 * access: RESEND_INBOUND_API_KEY if set, otherwise RESEND_API_KEY. A sending-only key is refused;
 * the reply is then still recorded (and the follow-up still cancelled), only without its text.
 */

let client: Resend | undefined;
const reader = () => (client ??= new Resend(env().RESEND_INBOUND_API_KEY ?? env().RESEND_API_KEY));

const MAX_LENGTH = 5000;

export type ReplyText = { text: string | null; error?: string };

export async function fetchReplyText(emailId: string): Promise<ReplyText> {
  try {
    const { data, error } = await reader().emails.receiving.get(emailId);
    if (error || !data) return { text: null, error: error?.message ?? "Resend returned no email" };
    const body = data.text?.trim() ? data.text : data.html ? htmlToText(data.html) : "";
    const text = stripQuotedText(body).slice(0, MAX_LENGTH);
    return { text: text || null, error: text ? undefined : "The reply has no text" };
  } catch (error) {
    return { text: null, error: error instanceof Error ? error.message : String(error) };
  }
}

/** Plain text from an HTML email: line breaks kept, tags and entities removed. */
export function htmlToText(html: string): string {
  return html
    .replace(/<(style|script|head)[\s\S]*?<\/\1>/gi, "")
    // Quoted history in most email apps: drop it here, before the markup is gone.
    .replace(/<blockquote[\s\S]*<\/blockquote>/gi, "")
    .replace(/<div[^>]*class="?gmail_quote[\s\S]*$/i, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|tr|h\d)>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&");
}

/**
 * Removes the earlier emails that email apps copy below a reply, so only what the person wrote
 * is kept. It cuts at the first line that starts the quoted part:
 *   "On Thu, 18 Dec 2026 at 10:00, Jumeirah American Clinic <care@…> wrote:" (Gmail, Apple Mail;
 *     often wrapped over two lines), its Arabic form "في … كتب …", "> quoted lines",
 *   "-----Original Message-----", Outlook's "From: …" header block or its "________" divider.
 * If the cut would leave nothing (the person typed inside the quote), the whole text is kept.
 */
export function stripQuotedText(input: string): string {
  const lines = input.replace(/\r\n?/g, "\n").split("\n");
  const startsQuote = (line: string, next = "") => {
    // Email apps wrap Arabic quote lines in invisible direction marks: drop them before matching.
    const l = line.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, "").trim();
    return (
      /^>/.test(l) ||
      /^-{2,}\s*(original message|forwarded message)/i.test(l) ||
      /^_{6,}$/.test(l) ||
      (/^(from|de|von):\s.+/i.test(l) && /^(sent|date|to|envoyé|gesendet):/i.test(next.trim())) ||
      /^on\s.+\bwrote:?$/i.test(l) ||
      (/^on\s.+/i.test(l) && /^.*\bwrote:?$/i.test(next.trim()) && next.trim().length < 120) ||
      /^في\s.+(كتب|كتبت)\s/.test(l)
    );
  };
  const cut = lines.findIndex((line, i) => startsQuote(line, lines[i + 1]));
  const kept = (cut === -1 ? lines : lines.slice(0, cut)).join("\n");
  const clean = (text: string) => text.replace(/[ \t]+$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
  return clean(kept) || clean(lines.join("\n"));
}
