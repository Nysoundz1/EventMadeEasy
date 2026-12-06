import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { parseEventDateTimeIso, slugify } from "@/lib/utils";
import { adminEventSchema } from "@/lib/validators";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiRole(["admin", "staff"]);
  if (!auth.ok) return auth.response;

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

  const supabase = await createClient();
  const { data: event, error } = await supabase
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
    .single();

  if (error || !event) {
    if (error?.code === "23505") {
      return NextResponse.json(
        { error: "Another event already uses that URL slug." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: error?.message || "Failed to update event." },
      { status: 500 }
    );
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

  const supabase = await createClient();
  const { error } = await supabase.from("events").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to delete event." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true });
}
