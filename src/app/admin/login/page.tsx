import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { sanitizeRedirectPath } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();
  const serviceKeyConfigured = hasServiceRoleKey();

  let needsFirstAdmin = false;
  if (configured && serviceKeyConfigured) {
    try {
      const admin = createAdminClient();
      const { count } = await admin
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("role", "admin");
      needsFirstAdmin = (count ?? 0) === 0;
    } catch {
      needsFirstAdmin = false;
    }
  }

  return (
    <AdminLoginForm
      configured={configured}
      serviceKeyConfigured={serviceKeyConfigured}
      needsFirstAdmin={needsFirstAdmin}
      unauthorizedError={params.error === "unauthorized"}
      nextPath={sanitizeRedirectPath(params.next, "/admin")}
    />
  );
}
