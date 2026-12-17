import { z } from "zod";
import { leadSchema } from "@/lib/validation";
import { submitLead } from "@/server/services/leads";

/**
 * POST /api/leads: the appointment form posts here.
 * Validates with the same schema as the form, saves the lead and sends the brochure email.
 */
export async function POST(request: Request) {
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

  try {
    await submitLead(parsed.data);
  } catch (error) {
    console.error("[api/leads] Could not save lead:", error instanceof Error ? error.message : error);
    return Response.json(
      { message: "Sorry, we could not send your request. Please try again or call us on 800-522823." },
      { status: 503 },
    );
  }

  // New and repeat submissions get the same answer, so the form never reveals whether an
  // email address already has a request on file (it is health-related information).
  const firstName = parsed.data.fullName.split(" ")[0];
  return Response.json(
    {
      message: `Thank you, ${firstName}. We have received your request and emailed you our brochure. Our team will contact you shortly.`,
    },
    { status: 201 },
  );
}
