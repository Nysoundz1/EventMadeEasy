import { notFound, redirect } from "next/navigation";
import { EventQrPosterClient } from "@/components/admin/EventQrPosterClient";
import { EventSubNav } from "@/components/admin/EventSubNav";
import { getAdminEventById } from "@/lib/admin-events";
import { getCurrentUserProfile } from "@/lib/auth";
import { getPublicContactInfo, getSiteUrl } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function EventQrPosterPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ mode?: string }>;
}) {
  const [{ id }, resolvedSearch] = await Promise.all([params, searchParams]);
  const { profile } = await getCurrentUserProfile();
  if (!profile) redirect("/admin/login");

  const event = await getAdminEventById(id, profile);
  if (!event) {
    notFound();
  }

  const siteUrl = getSiteUrl();
  const contact = getPublicContactInfo();
  const registrationUrl = `${siteUrl}/events/${event.slug}`;
  const onsiteCheckInUrl = `${siteUrl}/events/${event.slug}/checkin`;
  const initialMode =
    resolvedSearch.mode === "checkin" ||
    resolvedSearch.mode === "onsite_checkin"
      ? "onsite_checkin"
      : "register";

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
        registrationUrl={registrationUrl}
        onsiteCheckInUrl={onsiteCheckInUrl}
        initialMode={initialMode}
        supportPhone={contact.phone}
        supportEmail={contact.email}
      />
    </div>
  );
}
