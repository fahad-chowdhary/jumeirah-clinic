import { z } from "zod";
import { leadSchema } from "@/lib/validation";
import { clientKey, rateLimit, tooManyRequests } from "@/server/rateLimit";
import { submitLead } from "@/server/services/leads";

/**
 * POST /api/leads: the appointment form posts here.
 * Validates with the same schema as the form, saves the lead and sends the brochure email.
 * Rate limited: 3 requests per minute from the same visitor, checked before anything else.
 */
const LEAD_RATE_LIMIT = { limit: 3, windowSeconds: 60 };

export async function POST(request: Request) {
  const limited = await rateLimit({ key: clientKey(request, "leads"), ...LEAD_RATE_LIMIT });
  if (!limited.ok) {
    return tooManyRequests(
      limited,
      `You've sent several requests in a short time. Please wait ${limited.retryAfterSeconds} seconds and try again, or call us on 800-522823.`,
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ message: "The request body must be JSON." }, { status: 400 });
  }

  const parsed = leadSchema.safeParse(body);
  if (!parsed.success) {
    const { fieldErrors } = z.flattenError(parsed.error);
    // A filled honeypot means a bot: answer as if it worked and do nothing.
    if (fieldErrors.website) return Response.json({ message: "Thank you." }, { status: 201 });
    return Response.json({ message: "Please check the highlighted fields.", fieldErrors }, { status: 422 });
  }

  let result;
  try {
    result = await submitLead(parsed.data);
  } catch (error) {
    console.error("[api/leads] Could not save lead:", error instanceof Error ? error.message : error);
    return Response.json(
      { message: "Sorry, we could not send your request. Please try again or call us on 800-522823." },
      { status: 503 },
    );
  }

  if (result.duplicate) {
    // Not an error: the request is already on file. The form shows this as a friendly notice.
    return Response.json(
      {
        duplicate: true,
        message: `Thank you, ${result.firstName}. We already have your appointment request on file, and our care team will be in touch with you shortly. If you need to change any details, please call us on 800-522823.`,
      },
      { status: 200 },
    );
  }

  return Response.json(
    {
      duplicate: false,
      message: `Thank you, ${result.firstName}. We have received your request and emailed you our brochure. Our team will contact you shortly.`,
    },
    { status: 201 },
  );
}
