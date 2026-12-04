import { EventsManagerClient } from "@/components/admin/EventsManagerClient";
import { getCurrentUserProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { EventRecord, EventWithStats } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ create?: string }>;
}) {
  const params = await searchParams;
  const { profile } = await getCurrentUserProfile();
  const supabase = await createClient();

  const { data: eventsData } = await supabase
    .from("events")
    .select("*")
    .order("start_date", { ascending: true });

  const events = (eventsData || []) as EventRecord[];
  const eventIds = events.map((e) => e.id);

  const { data: participants } =
    eventIds.length > 0
      ? await supabase
          .from("participants")
          .select("event_id, checked_in")
          .in("event_id", eventIds)
      : { data: [] as Array<{ event_id: string; checked_in: boolean }> };

  const statsMap = new Map<string, { registered: number; checkedIn: number }>();
  for (const row of participants || []) {
    const cur = statsMap.get(row.event_id) || { registered: 0, checkedIn: 0 };
    cur.registered += 1;
    if (row.checked_in) cur.checkedIn += 1;
    statsMap.set(row.event_id, cur);
  }

  const enriched: EventWithStats[] = events.map((e) => {
    const s = statsMap.get(e.id) || { registered: 0, checkedIn: 0 };
    return {
      ...e,
      registered_count: s.registered,
      checked_in_count: s.checkedIn,
      sms_sent_count: 0,
    };
  });

  return (
    <EventsManagerClient
      initialEvents={enriched}
      role={profile?.role || "organizer"}
      openCreateInitially={params.create === "1"}
    />
  );
}
