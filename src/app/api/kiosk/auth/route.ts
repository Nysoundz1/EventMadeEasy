import crypto from "crypto";
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { getKioskCookieName, signKioskToken } from "@/lib/kiosk-auth";
import { kioskAuthSchema } from "@/lib/validators";

function safePinEquals(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json(
      {
        error:
          "Supabase URL and Service Role Key must be configured in .env.local to unlock Tablet Kiosk mode.",
      },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = kioskAuthSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid PIN format." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: event, error } = await admin
    .from("events")
    .select("id, title, status, kiosk_pin")
    .eq("id", parsed.data.eventId)
    .maybeSingle();

  if (error || !event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  if (event.status === "completed") {
    return NextResponse.json(
      {
        error:
          "This event is marked as completed. Reopen its status in Admin Events to use the Kiosk.",
      },
      { status: 409 }
    );
  }

  if (!safePinEquals(parsed.data.pin, event.kiosk_pin)) {
    return NextResponse.json(
      { error: "Incorrect Kiosk PIN. Check the event PIN in Admin Events." },
      { status: 401 }
    );
  }

  const token = signKioskToken(event.id);
  const response = NextResponse.json({ ok: true, eventId: event.id });
  response.cookies.set(getKioskCookieName(event.id), token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24,
  });

  return response;
}

export async function DELETE(request: Request) {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json({ error: "Service unavailable." }, { status: 503 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  const parsed = kioskAuthSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Enter the Kiosk PIN to exit." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: event } = await admin
    .from("events")
    .select("id, kiosk_pin")
    .eq("id", parsed.data.eventId)
    .maybeSingle();

  if (!event || !safePinEquals(parsed.data.pin, event.kiosk_pin)) {
    return NextResponse.json(
      { error: "Incorrect PIN. Staff PIN is required to exit Kiosk mode." },
      { status: 401 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(getKioskCookieName(event.id));
  return response;
}
