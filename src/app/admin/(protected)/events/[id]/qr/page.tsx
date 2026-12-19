import { notFound, redirect } from "next/navigation";
import { EventQrPosterClient } from "@/components/admin/EventQrPosterClient";
import { EventSubNav } from "@/components/admin/EventSubNav";
import { getAdminEventById } from "@/lib/admin-events";
import { getCurrentUserProfile } from "@/lib/auth";
import { getPublicContactInfo, getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function EventQrPosterPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { profile } = await getCurrentUserProfile();
  if (!profile) redirect("/admin/login");

  const event = await getAdminEventById(id, profile);
  if (!event) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const contact = getPublicContactInfo();
  const eventUrl = `${siteUrl}/events/${event.slug}`;

  return (
    <div>
      <EventSubNav
        eventId={event.id}
        eventTitle={event.title}
        eventSlug={event.slug}
        role={profile.role}
      />
      <EventQrPosterClient
        event={event}
        eventUrl={eventUrl}
        supportPhone={contact.phone}
        supportEmail={contact.email}
      />
    </div>
  );
}
