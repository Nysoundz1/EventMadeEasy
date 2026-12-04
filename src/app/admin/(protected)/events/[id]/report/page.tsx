import { notFound, redirect } from "next/navigation";
import { EventReportClient } from "@/components/admin/EventReportClient";
import { EventSubNav } from "@/components/admin/EventSubNav";
import { getCurrentUserProfile } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { EventRecord, Participant } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function EventReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { profile } = await getCurrentUserProfile();
  if (!profile) redirect("/admin/login");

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

  const { data: participantsData } = await supabase
    .from("participants")
    .select("*")
    .eq("event_id", id)
    .order("checked_in_at", { ascending: true });

  const participants = (participantsData || []) as Participant[];

  // Compute hourly check-in timeline
  const hourBuckets = new Map<string, number>();
  for (const p of participants) {
    if (!p.checked_in || !p.checked_in_at) continue;
    const d = new Date(p.checked_in_at);
    if (Number.isNaN(d.getTime())) continue;
    const hourNum = d.getHours();
    const label = `${String(hourNum).padStart(2, "0")}:00`;
    hourBuckets.set(label, (hourBuckets.get(label) || 0) + 1);
  }
  const hourlyData = Array.from(hourBuckets.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([hour, checkIns]) => ({ hour, checkIns }));

  // Compute registration source mix
  const onlineCount = participants.filter(
    (p) => p.registration_source === "online"
  ).length;
  const kioskCount = participants.filter(
    (p) => p.registration_source === "onsite_kiosk"
  ).length;
  const importCount = participants.filter(
    (p) => p.registration_source === "admin_import"
  ).length;

  const sourceData = [
    { name: "Online Pre-Reg", value: onlineCount, color: "#4f46e5" },
    { name: "Onsite Kiosk", value: kioskCount, color: "#10b981" },
    { name: "Admin Import", value: importCount, color: "#f59e0b" },
  ];

  // Top organizations
  const orgCounts = new Map<string, number>();
  for (const p of participants) {
    const org = p.organization?.trim();
    if (!org) continue;
    orgCounts.set(org, (orgCounts.get(org) || 0) + 1);
  }
  const topOrganizations = Array.from(orgCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)
    .map(([name, count]) => ({ name, count }));

  // Safe aggregate SMS stats (admin/staff query direct; organizer gets aggregate counts safely via server admin client after RLS event access verified)
  const smsReader =
    profile.role === "organizer" && hasServiceRoleKey()
      ? createAdminClient()
      : supabase;

  const { data: smsRows } = await smsReader
    .from("sms_logs")
    .select("message_type, status")
    .eq("event_id", id);

  const logs = smsRows || [];
  const totalSms = logs.length;
  const deliveredSms = logs.filter(
    (l) => l.status === "sent" || l.status === "mocked"
  ).length;
  const failedSms = logs.filter((l) => l.status === "failed").length;
  const deliveryRate =
    totalSms > 0 ? Math.round((deliveredSms / totalSms) * 100) : 100;

  const smsSummary = {
    total: totalSms,
    delivered: deliveredSms,
    failed: failedSms,
    deliveryRate,
    byType: {
      registration: logs.filter((l) => l.message_type === "registration")
        .length,
      welcome: logs.filter((l) => l.message_type === "welcome").length,
      thank_you: logs.filter((l) => l.message_type === "thank_you").length,
      custom: logs.filter((l) => l.message_type === "custom").length,
    },
  };

  return (
    <div>
      <EventSubNav
        eventId={event.id}
        eventTitle={event.title}
        eventSlug={event.slug}
        role={profile.role}
      />
      <EventReportClient
        event={event}
        participants={participants}
        hourlyData={hourlyData}
        sourceData={sourceData}
        topOrganizations={topOrganizations}
        smsSummary={smsSummary}
      />
    </div>
  );
}
