// Supabase Auth "Send SMS" hook: delivers phone sign-in codes through Termii.
// Auth calls this with a Standard Webhooks signature; anything unsigned is rejected.
// Secrets: SEND_SMS_HOOK_SECRET (from Auth > Hooks), TERMII_API_KEY, TERMII_BASE_URL,
//          TERMII_SENDER_ID (Termii-managed ID while testing, "Buildar" once approved),
//          TERMII_CHANNEL (optional, default "dnd" so codes reach do-not-disturb numbers).
import { Webhook } from "standardwebhooks";

const env = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`missing secret ${name}`);
  return value;
};

const message = (otp: string) =>
  `Your Buildar verification code is ${otp}. It expires in 10 minutes. Do not share it with anyone.`;

Deno.serve(async (req) => {
  const body = await req.text();
  let phone: string, otp: string;
  try {
    const hook = new Webhook(env("SEND_SMS_HOOK_SECRET").replace("v1,whsec_", ""));
    const payload = hook.verify(body, Object.fromEntries(req.headers)) as {
      user: { phone: string };
      sms: { otp: string };
    };
    ({ phone } = payload.user);
    ({ otp } = payload.sms);
  } catch {
    return Response.json({ error: { http_code: 401, message: "invalid signature" } }, { status: 401 });
  }
  // Signed by Auth, but checked anyway before it reaches Termii: digits-only phone and code.
  if (!/^[1-9]\d{7,14}$/.test(phone ?? "") || !/^\d{4,10}$/.test(otp ?? "")) {
    return Response.json({ error: { http_code: 400, message: "bad phone or code" } }, { status: 400 });
  }

  const res = await fetch(`${env("TERMII_BASE_URL").replace(/\/$/, "")}/api/sms/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: env("TERMII_API_KEY"),
      to: phone, // Supabase stores phones as country code + number, no '+', which Termii expects
      from: env("TERMII_SENDER_ID"),
      sms: message(otp),
      type: "plain",
      channel: Deno.env.get("TERMII_CHANNEL") ?? "dnd",
    }),
  });

  if (!res.ok) {
    // Logged for us; never echo the code or API key back.
    console.error("termii send failed", res.status, await res.text());
    return Response.json({ error: { http_code: 502, message: "could not send the code, try again" } }, { status: 502 });
  }
  return Response.json({});
});
