import { redirect } from "next/navigation";
import { TeamManagerClient } from "@/components/admin/TeamManagerClient";
import { getCurrentUserProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  const { profile } = await getCurrentUserProfile();
  if (!profile) redirect("/admin/login");
  if (profile.role !== "admin") redirect("/admin?restricted=admin_only");

  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <TeamManagerClient
      initialProfiles={(data || []) as Profile[]}
      currentUserId={profile.id}
    />
  );
}
