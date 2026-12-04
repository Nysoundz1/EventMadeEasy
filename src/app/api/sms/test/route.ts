import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { normalizePhone } from "@/lib/phone";
import { sendSms } from "@/lib/sms";
import { createClient } from "@/lib/supabase/server";
import { testSmsSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = testSmsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid test SMS payload." },
      { status: 400 }
    );
  }

  const phoneNorm = normalizePhone(parsed.data.phone);
  if (!phoneNorm.valid) {
    return NextResponse.json({ error: phoneNorm.error }, { status: 400 });
  }

  const result = await sendSms({
    to: phoneNorm.e164,
    body: parsed.data.message,
    eventId: parsed.data.eventId || null,
    messageType: "custom",
  });

  if (parsed.data.eventId) {
    const supabase = await createClient();
    await supabase.from("sms_logs").insert({
      event_id: parsed.data.eventId,
      participant_id: null,
      recipient_phone: phoneNorm.e164,
      message_type: "custom",
      message_body: parsed.data.message,
      provider: result.provider,
      status: result.status,
      provider_response: result.response,
    });
  }

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error || "Test SMS failed to dispatch.", result },
      { status: 502 }
    );
  }

  return NextResponse.json({ ok: true, result });
}
