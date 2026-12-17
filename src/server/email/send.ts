import "server-only";
import { Resend } from "resend";
import { env } from "../env";

/**
 * The only file that talks to the email provider. Swapping Resend for another provider means
 * changing this file and nothing else.
 */
let client: Resend | undefined;
export const resend = () => (client ??= new Resend(env().RESEND_API_KEY));

export class EmailSendError extends Error {}

export type OutgoingEmail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
  /**
   * Same key = same email. If the same email is requested again within 24 hours (a retry after a
   * timeout, or a crash before the result was saved), Resend returns the first result instead of
   * sending a second copy.
   */
  idempotencyKey: string;
  tags?: { name: string; value: string }[];
};

export async function sendEmail(email: OutgoingEmail): Promise<{ id: string }> {
  const { data, error } = await resend().emails.send(
    {
      from: env().EMAIL_FROM,
      to: email.to,
      subject: email.subject,
      html: email.html,
      text: email.text,
      replyTo: email.replyTo,
      tags: email.tags,
    },
    { idempotencyKey: email.idempotencyKey },
  );
  if (error || !data) throw new EmailSendError(error ? `${error.name}: ${error.message}` : "No response from Resend");
  return { id: data.id };
}
