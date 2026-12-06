import { redirect } from "next/navigation";
import { PortfolioManagerClient } from "@/components/admin/PortfolioManagerClient";
import { getCurrentUserProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { PortfolioItem } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminPortfolioPage() {
  const { profile } = await getCurrentUserProfile();
  if (!profile) redirect("/admin/login");
  if (profile.role !== "admin") redirect("/admin?restricted=admin_only");

  const supabase = await createClient();
  const { data } = await supabase
    .from("portfolio_items")
    .select("*")
    .order("display_order", { ascending: true })
    .order("event_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  return (
    <PortfolioManagerClient
      initialItems={(data || []) as PortfolioItem[]}
    />
  );
}
