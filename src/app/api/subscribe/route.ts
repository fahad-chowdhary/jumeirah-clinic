import { z } from "zod";
import { subscribeSchema } from "@/lib/validation";

/**
 * POST /api/subscribe: the footer signup posts here.
 * Current stage: validation only. Saving to the subscribers collection comes with the database step.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    const message = z.flattenError(parsed.error).fieldErrors.email?.[0] ?? "Please enter a valid email address";
    return Response.json({ message }, { status: 422 });
  }
  return Response.json({ message: "Thanks for subscribing. Look out for health tips from JAC." }, { status: 201 });
}
