import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUuid, parseEventDateTimeIso, slugify } from "@/lib/utils";
import { adminEventSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      { error: "Server configuration incomplete." },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const bodyObj =
    typeof rawBody === "object" && rawBody !== null
      ? (rawBody as Record<string, unknown>)
      : {};
  const normalizedSlug =
    typeof bodyObj.slug === "string" && bodyObj.slug.trim()
      ? slugify(bodyObj.slug)
      : typeof bodyObj.title === "string"
        ? slugify(bodyObj.title)
        : "";

  const parsed = adminEventSchema.safeParse({
    ...bodyObj,
    slug: normalizedSlug,
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: parsed.error.issues[0]?.message || "Invalid event details.",
        issues: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: event, error } = await admin
    .from("events")
    .update({
      title: parsed.data.title,
      slug: parsed.data.slug,
      category: parsed.data.category,
      description: parsed.data.description,
      venue: parsed.data.venue,
      start_date: parseEventDateTimeIso(parsed.data.startDate),
      end_date: parseEventDateTimeIso(parsed.data.endDate),
      banner_url: parsed.data.bannerUrl || null,
      capacity: parsed.data.capacity,
      is_published: parsed.data.isPublished,
      status: parsed.data.status,
      kiosk_pin: parsed.data.kioskPin,
      registration_sms_template: parsed.data.registrationSmsTemplate,
      welcome_sms_template: parsed.data.welcomeSmsTemplate,
      thank_you_sms_template: parsed.data.thankYouSmsTemplate,
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Another event already uses that URL slug." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: error.message || "Failed to update event." },
      { status: 500 }
    );
  }

  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  return NextResponse.json({ event });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      { error: "Server configuration incomplete." },
      { status: 503 }
    );
  }

  const admin = createAdminClient();
  const { data: deleted, error } = await admin
    .from("events")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to delete event." },
      { status: 500 }
    );
  }

  if (!deleted) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
