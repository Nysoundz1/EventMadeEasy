import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  getPublicContactInfo,
  hasServiceRoleKey,
  isSupabaseConfigured,
} from "@/lib/env";
import { normalizePhone } from "@/lib/phone";
import {
  getClientIp,
  rateLimitAction,
  tooManyRequestsResponse,
} from "@/lib/rate-limit";
import { buildWhatsAppUrl, generateBookingReference } from "@/lib/utils";
import { bookingInquirySchema } from "@/lib/validators";

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json(
      {
        error: "Booking submissions are temporarily unavailable. Please try again shortly.",
      },
      { status: 503 }
    );
  }

  const ipLimit = await rateLimitAction({
    key: `booking:ip:${getClientIp(request)}`,
    action: "consume",
    maxAttempts: 8,
    windowSeconds: 900,
    blockSeconds: 900,
  });
  if (!ipLimit.allowed) {
    return tooManyRequestsResponse(
      "Too many booking inquiries submitted. Please wait a few minutes or chat via WhatsApp.",
      ipLimit.retryAfterSeconds
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = bookingInquirySchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid booking request.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const phoneNorm = normalizePhone(parsed.data.phone);
  if (!phoneNorm.valid) {
    return NextResponse.json({ error: phoneNorm.error }, { status: 400 });
  }

  const referenceCode = generateBookingReference();
  const payload = {
    reference_code: referenceCode,
    client_name: parsed.data.clientName,
    organization: parsed.data.organization || null,
    email: parsed.data.email,
    phone: phoneNorm.e164,
    event_type: parsed.data.eventType,
    event_date: parsed.data.eventDate,
    expected_guests: parsed.data.expectedGuests,
    tablets_needed: parsed.data.tabletsNeeded,
    notes: parsed.data.notes || null,
    status: "new" as const,
  };

  const admin = createAdminClient();
  const { data: inserted, error } = await admin
    .from("booking_inquiries")
    .insert(payload)
    .select(
      "id, reference_code, client_name, organization, event_type, event_date, expected_guests, tablets_needed"
    )
    .single();

  if (error) {
    return NextResponse.json(
      { error: "Could not submit booking inquiry. Please try again." },
      { status: 500 }
    );
  }

  const { whatsappNumber } = getPublicContactInfo();
  const summaryLines = [
    `Hello EventWithNexGenDS! I just submitted a service booking inquiry.`,
    `Ref: ${referenceCode}`,
    `Name: ${parsed.data.clientName}${parsed.data.organization ? ` (${parsed.data.organization})` : ""}`,
    `Event Type: ${parsed.data.eventType}`,
    `Date: ${parsed.data.eventDate}`,
    `Expected Guests: ${parsed.data.expectedGuests}`,
    `Tablets & Stands: ${parsed.data.tabletsNeeded}`,
    parsed.data.notes ? `Notes: ${parsed.data.notes}` : null,
  ]
    .filter(Boolean)
    .join("\n");

  const whatsappUrl = buildWhatsAppUrl(whatsappNumber, summaryLines);

  return NextResponse.json(
    {
      inquiry: inserted ?? { ...payload, id: referenceCode },
      whatsappUrl,
    },
    { status: 201 }
  );
}
