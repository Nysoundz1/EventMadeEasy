import { redirect } from "next/navigation";
import { BookingsManagerClient } from "@/components/admin/BookingsManagerClient";
import { getCurrentUserProfile } from "@/lib/auth";
import { getSiteUrl } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import type { BookingInquiry } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminBookingsPage() {
  const { profile } = await getCurrentUserProfile();
  if (!profile) redirect("/admin/login");
  if (profile.role !== "admin") redirect("/admin?restricted=admin_only");

  const supabase = await createClient();
  const { data } = await supabase
    .from("booking_inquiries")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <BookingsManagerClient
      initialBookings={(data || []) as BookingInquiry[]}
      policyUrl={`${getSiteUrl()}/policy`}
    />
  );
}
