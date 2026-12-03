import { toE164 } from "@/lib/emergency/config";
import { BookingError, familyRespondToCompletion, findBookingAwaitingFamilyReply } from "@/server/emergency/bookings";
import { appUrl } from "@/server/emergency/env";
import { isValidTwilioSignature, twiml } from "@/server/emergency/sms";

export const dynamic = "force-dynamic";

/** Inbound SMS: families reply YES/NO to "Is the job complete?". */
export async function POST(req: Request) {
  const form = await req.formData();
  const params: Record<string, string> = {};
  form.forEach((value, key) => {
    params[key] = String(value);
  });

  // Twilio signs the exact URL configured in the console.
  const url = `${appUrl()}/api/webhooks/twilio`;
  if (!isValidTwilioSignature(url, params, req.headers.get("x-twilio-signature"))) {
    return new Response("Invalid signature", { status: 403 });
  }

  const reply = (params.Body ?? "").trim().toUpperCase();
  const isYes = /^(Y|YES|YEP|YEAH|DONE)\b/.test(reply);
  const isNo = /^(N|NO|NOPE|NOT YET)\b/.test(reply);
  if (!isYes && !isNo) return twiml(); // STOP/HELP etc. are handled by Twilio

  const from = toE164(params.From);
  const booking = from ? await findBookingAwaitingFamilyReply(from) : null;
  if (!booking) return twiml("We couldn't find a booking waiting on your reply. Questions? Visit your booking page on Ayah.");

  try {
    return twiml(await familyRespondToCompletion(booking.id, null, isYes));
  } catch (err) {
    if (err instanceof BookingError) return twiml(err.message);
    throw err;
  }
}
