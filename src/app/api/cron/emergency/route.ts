import { runEmergencySweep } from "@/server/emergency/bookings";

export const dynamic = "force-dynamic";

/**
 * Advances emergency bookings on a clock: expires unanswered requests, sends the
 * "is the job complete?" text, and auto-pays at the end time.
 *
 * Needs to be hit about once a minute. Vercel Cron only runs every minute on Pro, so on
 * Hobby point an external scheduler (e.g. Upstash QStash or cron-job.org) at this URL with
 * `Authorization: Bearer $CRON_SECRET`.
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
