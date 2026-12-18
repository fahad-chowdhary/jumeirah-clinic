import { z } from "zod";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { format } from "@/i18n/format";
import { getMessages } from "@/i18n/messages";
import { createLeadSchema } from "@/lib/validation";
import { clientKey, rateLimit, tooManyRequests } from "@/server/rateLimit";
import { submitLead } from "@/server/services/leads";

/**
 * POST /api/leads: the appointment form posts here.
 * Validates with the same schema as the form, saves the lead and sends the brochure email.
 * Answers in the visitor's language (the form sends "locale": "en" or "ar"), which is also saved
 * on the lead so every email to this person uses it.
 * Rate limited: 3 requests per minute from the same visitor, checked before anything else.
 */
const LEAD_RATE_LIMIT = { limit: 3, windowSeconds: 60 };

export async function POST(request: Request) {
  let body: unknown;
  let bodyError = false;
  try {
    body = await request.json();
  } catch {
    bodyError = true;
  }
  const requested = (body as { locale?: unknown } | null)?.locale;
  const locale = isLocale(requested) ? requested : DEFAULT_LOCALE;
  const t = getMessages(locale);

  const limited = await rateLimit({ key: clientKey(request, "leads"), ...LEAD_RATE_LIMIT });
  if (!limited.ok) {
    return tooManyRequests(limited, format(t.api.rateLimited, { seconds: limited.retryAfterSeconds }, locale));
  }
  if (bodyError) return Response.json({ message: t.api.badJson }, { status: 400 });

  const parsed = createLeadSchema(t.form.errors).safeParse(body);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    // A filled honeypot means a bot: answer as if it worked and do nothing.
    if (fieldErrors.website) return Response.json({ message: t.api.honeypot }, { status: 201 });
    return Response.json({ message: t.form.checkFields, fieldErrors }, { status: 422 });
  }

  let result;
  try {
    result = await submitLead(parsed.data, locale);
  } catch (error) {
    console.error("[api/leads] Could not save lead:", error instanceof Error ? error.message : error);
    return Response.json({ message: t.api.saveFailed }, { status: 503 });
  }

  if (result.duplicate) {
    // Not an error: the request is already on file. The form shows this as a friendly notice.
    return Response.json({ duplicate: true, message: format(t.api.duplicate, { name: result.firstName }) }, { status: 200 });
  }
  return Response.json({ duplicate: false, message: format(t.api.received, { name: result.firstName }) }, { status: 201 });
}
