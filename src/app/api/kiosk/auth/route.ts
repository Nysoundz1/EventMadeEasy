import crypto from "crypto";
import { NextResponse } from "next/server";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { getKioskCookieName, signKioskToken } from "@/lib/kiosk-auth";
import {
  getClientIp,
  rateLimitAction,
  tooManyRequestsResponse,
} from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { kioskAuthSchema } from "@/lib/validators";

const PIN_IP_MAX_ATTEMPTS = 5;
const PIN_EVENT_MAX_ATTEMPTS = 30;
const PIN_WINDOW_SECONDS = 900; // 15 minutes
const PIN_BLOCK_SECONDS = 900; // 15 minutes

function safePinEquals(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

async function checkPinRateLimits(ip: string, eventId: string) {
  const ipKey = `kiosk-pin:ip:${ip}:${eventId}`;
  const evtKey = `kiosk-pin:evt:${eventId}`;

  const [ipCheck, evtCheck] = await Promise.all([
    rateLimitAction({
      key: ipKey,
      action: "check",
      maxAttempts: PIN_IP_MAX_ATTEMPTS,
      windowSeconds: PIN_WINDOW_SECONDS,
      blockSeconds: PIN_BLOCK_SECONDS,
    }),
    rateLimitAction({
      key: evtKey,
      action: "check",
      maxAttempts: PIN_EVENT_MAX_ATTEMPTS,
      windowSeconds: PIN_WINDOW_SECONDS,
      blockSeconds: PIN_BLOCK_SECONDS,
    }),
  ]);

  if (!ipCheck.allowed) {
    return { ipKey, evtKey, blockedSeconds: ipCheck.retryAfterSeconds };
  }
  if (!evtCheck.allowed) {
    return { ipKey, evtKey, blockedSeconds: evtCheck.retryAfterSeconds };
  }

  return { ipKey, evtKey, blockedSeconds: 0 };
}

async function recordFailedPinAttempt(ipKey: string, evtKey: string) {
  const [ipHit, evtHit] = await Promise.all([
    rateLimitAction({
      key: ipKey,
      action: "hit",
      maxAttempts: PIN_IP_MAX_ATTEMPTS,
      windowSeconds: PIN_WINDOW_SECONDS,
      blockSeconds: PIN_BLOCK_SECONDS,
    }),
    rateLimitAction({
      key: evtKey,
      action: "hit",
      maxAttempts: PIN_EVENT_MAX_ATTEMPTS,
      windowSeconds: PIN_WINDOW_SECONDS,
      blockSeconds: PIN_BLOCK_SECONDS,
    }),
  ]);

  if (!ipHit.allowed) return ipHit.retryAfterSeconds;
  if (!evtHit.allowed) return evtHit.retryAfterSeconds;
  return 0;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json(
      {
        error: "Tablet Kiosk authentication requires full server configuration.",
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

  const ip = getClientIp(request);
  const { ipKey, evtKey, blockedSeconds } = await checkPinRateLimits(
    ip,
    parsed.data.eventId
  );
  if (blockedSeconds > 0) {
    return tooManyRequestsResponse(
      "Too many incorrect Kiosk PIN attempts. Please wait 15 minutes or ask a supervisor.",
      blockedSeconds
    );
  }

  const admin = createAdminClient();
  const { data: event, error } = await admin
    .from("events")
    .select("id, title, status, kiosk_pin")
    .eq("id", parsed.data.eventId)
    .maybeSingle();

  if (error || !event) {
    await recordFailedPinAttempt(ipKey, evtKey);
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
    const lockedAfterHit = await recordFailedPinAttempt(ipKey, evtKey);
    if (lockedAfterHit > 0) {
      return tooManyRequestsResponse(
        "Too many incorrect Kiosk PIN attempts. Kiosk unlock is temporarily locked.",
        lockedAfterHit
      );
    }
    return NextResponse.json(
      { error: "Incorrect Kiosk PIN. Check the event PIN in Admin Events." },
      { status: 401 }
    );
  }

  let token: string;
  try {
    token = signKioskToken(event.id);
  } catch {
    return NextResponse.json(
      { error: "Kiosk session security is not configured on this server." },
      { status: 503 }
    );
  }

  await rateLimitAction({
    key: ipKey,
    action: "reset",
    maxAttempts: PIN_IP_MAX_ATTEMPTS,
    windowSeconds: PIN_WINDOW_SECONDS,
  });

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

  const ip = getClientIp(request);
  const { ipKey, evtKey, blockedSeconds } = await checkPinRateLimits(
    ip,
    parsed.data.eventId
  );
  if (blockedSeconds > 0) {
    return tooManyRequestsResponse(
      "Too many incorrect Kiosk PIN attempts. Please wait before retrying.",
      blockedSeconds
    );
  }

  const admin = createAdminClient();
  const { data: event } = await admin
    .from("events")
    .select("id, kiosk_pin")
    .eq("id", parsed.data.eventId)
    .maybeSingle();

  if (!event || !safePinEquals(parsed.data.pin, event.kiosk_pin)) {
    const lockedAfterHit = await recordFailedPinAttempt(ipKey, evtKey);
    if (lockedAfterHit > 0) {
      return tooManyRequestsResponse(
        "Too many incorrect Kiosk PIN attempts. Please wait before retrying.",
        lockedAfterHit
      );
    }
    return NextResponse.json(
      { error: "Incorrect PIN. Staff PIN is required to exit Kiosk mode." },
      { status: 401 }
    );
  }

  await rateLimitAction({
    key: ipKey,
    action: "reset",
    maxAttempts: PIN_IP_MAX_ATTEMPTS,
    windowSeconds: PIN_WINDOW_SECONDS,
  });

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(getKioskCookieName(event.id));
  return response;
}
