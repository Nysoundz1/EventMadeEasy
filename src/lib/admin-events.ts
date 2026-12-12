import { hasServiceRoleKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isUuid } from "@/lib/utils";
import type { EventRecord, Profile } from "@/types/database";

const ORGANIZER_SAFE_EVENT_COLUMNS =
  "id, slug, title, category, description, venue, start_date, end_date, banner_url, capacity, is_published, status, created_by, created_at";

function redactOrganizerEvent(
  row: Omit<
    EventRecord,
    | "kiosk_pin"
    | "registration_sms_template"
    | "welcome_sms_template"
    | "thank_you_sms_template"
  >
): EventRecord {
  return {
    ...row,
    kiosk_pin: "",
    registration_sms_template: "",
    welcome_sms_template: "",
    thank_you_sms_template: "",
  };
}

/**
 * Loads events scoped strictly to the caller's role:
 * - Admin/Staff receive full event rows (via service role after auth check).
 * - Organizers receive only events they own with kiosk_pin & SMS templates stripped.
 */
export async function getAdminEventsList(
  profile: Profile
): Promise<EventRecord[]> {
  if (
    (profile.role === "admin" || profile.role === "staff") &&
    hasServiceRoleKey()
  ) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("events")
      .select("*")
      .order("start_date", { ascending: true });
    return (data || []) as EventRecord[];
  }

  const supabase = await createClient();
  let query = supabase
    .from("events")
    .select(ORGANIZER_SAFE_EVENT_COLUMNS)
    .order("start_date", { ascending: true });

  if (profile.role === "organizer") {
    query = query.eq("created_by", profile.id);
  }

  const { data } = await query;
  return (data || []).map((row) =>
    redactOrganizerEvent(row as Parameters<typeof redactOrganizerEvent>[0])
  );
}

/**
 * Loads a single event scoped strictly to the caller's role, validating UUID format first.
 */
export async function getAdminEventById(
  eventId: string,
  profile: Profile
): Promise<EventRecord | null> {
  if (!isUuid(eventId)) return null;

  if (
    (profile.role === "admin" || profile.role === "staff") &&
    hasServiceRoleKey()
  ) {
    const admin = createAdminClient();
    const { data } = await admin
      .from("events")
      .select("*")
      .eq("id", eventId)
      .maybeSingle();
    return (data as EventRecord | null) ?? null;
  }

  const supabase = await createClient();
  let query = supabase
    .from("events")
    .select(ORGANIZER_SAFE_EVENT_COLUMNS)
    .eq("id", eventId);

  if (profile.role === "organizer") {
    query = query.eq("created_by", profile.id);
  }

  const { data } = await query.maybeSingle();
  return data
    ? redactOrganizerEvent(data as Parameters<typeof redactOrganizerEvent>[0])
    : null;
}
