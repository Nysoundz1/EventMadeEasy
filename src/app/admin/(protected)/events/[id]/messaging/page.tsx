import { notFound, redirect } from "next/navigation";
import { EventSubNav } from "@/components/admin/EventSubNav";
import { ThankYouMessagingClient } from "@/components/admin/ThankYouMessagingClient";
import { getAdminEventById } from "@/lib/admin-events";
import { getCurrentUserProfile } from "@/lib/auth";
import { getAdminSmsBalance } from "@/lib/sms-balance";
import { createClient } from "@/lib/supabase/server";
import type { Participant, SmsLog } from "@/types/database";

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

  const event = await getAdminEventById(id, profile);
  if (!event) {
    notFound();
  }

  const supabase = await createClient();
  const isAdmin = profile.role === "admin";

  const [{ data: participants }, { data: smsLogs }, initialSmsBalance] =
    await Promise.all([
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
      isAdmin ? getAdminSmsBalance() : Promise.resolve(null),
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
        initialSmsBalance={initialSmsBalance}
      />
    </div>
  );
}
