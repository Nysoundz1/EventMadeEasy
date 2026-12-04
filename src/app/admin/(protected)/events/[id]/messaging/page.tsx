import { notFound, redirect } from "next/navigation";
import { EventSubNav } from "@/components/admin/EventSubNav";
import { ThankYouMessagingClient } from "@/components/admin/ThankYouMessagingClient";
import { getCurrentUserProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { EventRecord, Participant, SmsLog } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EventMessagingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { profile } = await getCurrentUserProfile();
  if (!profile) redirect("/admin/login");
  if (profile.role === "organizer") redirect("/admin?restricted=staff_only");

  const supabase = await createClient();
  const { data: eventData } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!eventData) {
    notFound();
  }

  const event = eventData as EventRecord;

  const [{ data: participants }, { data: smsLogs }] = await Promise.all([
    supabase
      .from("participants")
      .select("*")
      .eq("event_id", id)
      .order("full_name", { ascending: true }),
    supabase
      .from("sms_logs")
      .select("*")
      .eq("event_id", id)
      .order("sent_at", { ascending: false })
      .limit(100),
  ]);

  return (
    <div>
      <EventSubNav
        eventId={event.id}
        eventTitle={event.title}
        eventSlug={event.slug}
        role={profile.role}
      />
      <ThankYouMessagingClient
        event={event}
        initialParticipants={(participants || []) as Participant[]}
        initialLogs={(smsLogs || []) as SmsLog[]}
      />
    </div>
  );
}
