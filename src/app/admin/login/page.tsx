import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

function extractProjectRef(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/^https:\/\/([a-z0-9-]+)\.supabase\.co/i);
  return match ? match[1] : null;
}

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ setup?: string; error?: string; next?: string }>;
}) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();
  const serviceKeyConfigured = hasServiceRoleKey();
  const projectRef = extractProjectRef(process.env.NEXT_PUBLIC_SUPABASE_URL);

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
      projectRef={projectRef}
      setupMissing={params.setup === "missing"}
      unauthorizedError={params.error === "unauthorized"}
      nextPath={params.next || "/admin"}
    />
  );
}
