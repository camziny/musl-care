import { runEmergencySweep } from "@/server/emergency/bookings";

export const dynamic = "force-dynamic";

/**
 * Advances emergency bookings on a clock: expires unanswered requests, sends the
 * "is the job complete?" text, and auto-pays at the end time.
 *
 * Scheduled by Vercel Cron in vercel.json, which sends `Authorization: Bearer $CRON_SECRET`.
 * Runs hourly while there are no users; the EMERGENCY timings assume about once a minute.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const results = await runEmergencySweep();
  return Response.json(results);
}

export const POST = GET;
