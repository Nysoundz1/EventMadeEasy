import { redirect } from "next/navigation";
import { AdminShell } from "@/components/admin/AdminShell";
import { getCurrentUserProfile } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { configured, profile } = await getCurrentUserProfile();

  if (!configured || !profile) {
    redirect("/admin/login");
  }

  return <AdminShell profile={profile}>{children}</AdminShell>;
}
