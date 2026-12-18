import { z } from "zod";
import { DEFAULT_LOCALE, isLocale } from "@/i18n/config";
import { getMessages } from "@/i18n/messages";
import { createSubscribeSchema } from "@/lib/validation";
import { format } from "@/i18n/format";
import { clientKey, rateLimit, tooManyRequests } from "@/server/rateLimit";
import { subscribe } from "@/server/services/subscribers";

/**
 * POST /api/subscribe: the footer signup posts here. Answers in the visitor's language.
 * Rate limited (5 per minute per visitor) so a script cannot fill the list with junk addresses.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const requested = (body as { locale?: unknown } | null)?.locale;
  const locale = isLocale(requested) ? requested : DEFAULT_LOCALE;
  const t = getMessages(locale);

  const limited = await rateLimit({ key: clientKey(request, "subscribe"), limit: 5, windowSeconds: 60 });
  if (!limited.ok) return tooManyRequests(limited, format(t.subscribe.rateLimited, { seconds: limited.retryAfterSeconds }, locale));
  const parsed = createSubscribeSchema(t.form.errors).safeParse(body);
  if (!parsed.success) {
    const message = z.flattenError(parsed.error).fieldErrors.email?.[0] ?? t.form.errors.emailInvalid;
    return Response.json({ message }, { status: 422 });
  }
  try {
    await subscribe(parsed.data.email);
  } catch (error) {
    console.error("[api/subscribe] Could not save subscriber:", error instanceof Error ? error.message : error);
    return Response.json({ message: t.subscribe.failed }, { status: 503 });
  }
  return Response.json({ message: t.subscribe.success }, { status: 201 });
}
