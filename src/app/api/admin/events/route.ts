import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { parseEventDateTimeIso, slugify } from "@/lib/utils";
import { adminEventSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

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
  const autoSlug =
    typeof bodyObj.slug === "string" && bodyObj.slug.trim()
      ? slugify(bodyObj.slug)
      : typeof bodyObj.title === "string"
        ? slugify(bodyObj.title)
        : "";

  const parsed = adminEventSchema.safeParse({
    ...bodyObj,
    slug: autoSlug,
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
  const { data: existingSlug } = await admin
    .from("events")
    .select("id")
    .eq("slug", parsed.data.slug)
    .maybeSingle();

  const finalSlug = existingSlug
    ? `${parsed.data.slug}-${Math.floor(100 + Math.random() * 900)}`
    : parsed.data.slug;

  const { data: event, error } = await admin
    .from("events")
    .insert({
      title: parsed.data.title,
      slug: finalSlug,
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
      created_by: auth.profile.id,
    })
    .select("*")
    .single();

  if (error || !event) {
    return NextResponse.json(
      { error: error?.message || "Failed to create event." },
      { status: 500 }
    );
  }

  return NextResponse.json({ event }, { status: 201 });
}
