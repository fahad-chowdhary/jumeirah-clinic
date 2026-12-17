import { z } from "zod";
import { leadSchema } from "@/lib/validation";

/**
 * POST /api/leads: the appointment form posts here.
 *
 * Current stage: validates the request with the same schema as the form and returns the result.
 * NOT YET CONNECTED: saving the lead (MongoDB), the brochure email (Resend) and the 30-minute
 * follow-up (QStash) are the next build step. See README > "Status".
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

  const firstName = parsed.data.fullName.split(" ")[0];
  return Response.json(
    {
      message: `Thank you, ${firstName}. We have received your request and our team will contact you shortly.`,
    },
    { status: 201 },
  );
}
