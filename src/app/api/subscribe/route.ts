import { z } from "zod";
import { subscribeSchema } from "@/lib/validation";
import { subscribe } from "@/server/services/subscribers";

/** POST /api/subscribe: the footer signup posts here. */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = subscribeSchema.safeParse(body);
  if (!parsed.success) {
    const message = z.flattenError(parsed.error).fieldErrors.email?.[0] ?? "Please enter a valid email address";
    return Response.json({ message }, { status: 422 });
  }
  try {
    await subscribe(parsed.data.email);
  } catch (error) {
    console.error("[api/subscribe] Could not save subscriber:", error instanceof Error ? error.message : error);
    return Response.json({ message: "Sorry, something went wrong. Please try again." }, { status: 503 });
  }
  return Response.json({ message: "Thanks for subscribing. Look out for health tips from JAC." }, { status: 201 });
}
