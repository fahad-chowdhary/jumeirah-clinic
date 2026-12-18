import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "@/server/env";
import { SWEEP_PATH, verifyQStashRequest } from "@/server/qstash";
import { runSweep } from "@/server/services/sweep";

/**
 * The safety-net job (see server/services/sweep.ts).
 * POST: called every 5 minutes by a signed QStash schedule.
 * GET:  run by hand with "Authorization: Bearer <CRON_SECRET>", when CRON_SECRET is set.
 */
export async function POST(request: Request) {
  if ((await verifyQStashRequest(request, SWEEP_PATH)) === null) {
    return Response.json({ message: "Invalid signature" }, { status: 401 });
  }
  return Response.json(await runSweep());
}

/** Compares in constant time (hashing first makes both sides the same length). */
const sameSecret = (given: string, expected: string) =>
  timingSafeEqual(createHash("sha256").update(given).digest(), createHash("sha256").update(expected).digest());

export async function GET(request: Request) {
  const secret = env().CRON_SECRET;
  if (!secret || !sameSecret(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return Response.json({ message: "Unauthorized" }, { status: 401 });
  }
  return Response.json(await runSweep());
}
