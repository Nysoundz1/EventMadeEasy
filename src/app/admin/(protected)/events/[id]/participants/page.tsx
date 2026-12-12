import { notFound, redirect } from "next/navigation";
import { EventSubNav } from "@/components/admin/EventSubNav";
import { ParticipantsManagerClient } from "@/components/admin/ParticipantsManagerClient";
import { getAdminEventById } from "@/lib/admin-events";
import { getCurrentUserProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Participant } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EventParticipantsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { profile } = await getCurrentUserProfile();
  if (!profile) redirect("/admin/login");

  const typedEvent = await getAdminEventById(id, profile);
  if (!typedEvent) {
    notFound();
  }

  const supabase = await createClient();
  const { data: participants } = await supabase
    .from("participants")
    .select("*")
    .eq("event_id", id)
    .order("created_at", { ascending: false });

  return (
    <div>
      <EventSubNav
        eventId={typedEvent.id}
        eventTitle={typedEvent.title}
        eventSlug={typedEvent.slug}
        role={profile.role}
      />
      <ParticipantsManagerClient
        eventId={typedEvent.id}
        initialParticipants={(participants || []) as Participant[]}
        role={profile.role}
      />
    </div>
  );
}
