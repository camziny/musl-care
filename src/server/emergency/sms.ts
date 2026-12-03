import "server-only";
import crypto from "node:crypto";

/**
 * Twilio SMS via the REST API (no SDK needed for send + signature check).
 * Without TWILIO_* env vars, messages are logged instead of sent.
 */
function config() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const from = process.env.TWILIO_FROM_NUMBER;
  return sid && token && from ? { sid, token, from } : null;
}

/** Sends a text. Never throws: a failed text shouldn't roll back a booking state change. */
export async function sendSms(to: string | null | undefined, body: string) {
  if (!to) {
    console.warn("[sms] no recipient number; skipped:", body);
    return;
  }
  const cfg = config();
  if (!cfg) {
    console.info(`[sms:dev] to ${to}: ${body}`);
    return;
  }
  try {
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${cfg.sid}/Messages.json`, {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${cfg.sid}:${cfg.token}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ To: to, From: cfg.from, Body: body }),
    });
    if (!res.ok) console.error("[sms] Twilio error", res.status, await res.text());
  } catch (err) {
    console.error("[sms] send failed", err);
  }
}

/**
 * Validates X-Twilio-Signature: base64(HMAC-SHA1(authToken, url + sorted key/value pairs)).
 * https://www.twilio.com/docs/usage/webhooks/webhooks-security
 */
export function isValidTwilioSignature(url: string, params: Record<string, string>, signature: string | null) {
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (!token || !signature) return false;
  const data = Object.keys(params)
    .sort()
    .reduce((acc, key) => acc + key + params[key], url);
  const expected = crypto.createHmac("sha1", token).update(data, "utf8").digest("base64");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export function twiml(message?: string) {
  const escaped = message?.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const body = escaped ? `<Response><Message>${escaped}</Message></Response>` : "<Response></Response>";
  return new Response(body, { headers: { "Content-Type": "text/xml" } });
}
