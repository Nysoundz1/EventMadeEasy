import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import type { Profile, UserRole } from "@/types/database";

export async function getCurrentUserProfile(): Promise<{
  configured: boolean;
  profile: Profile | null;
}> {
  if (!isSupabaseConfigured()) {
    return { configured: false, profile: null };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return { configured: true, profile: null };
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id, full_name, email, role, created_at")
      .eq("id", user.id)
      .maybeSingle();

    return {
      configured: true,
      profile: (profile as Profile | null) ?? null,
    };
  } catch {
    return { configured: true, profile: null };
  }
}

export async function requireApiRole(
  allowedRoles: UserRole[] = ["admin", "staff"]
): Promise<
  | { ok: true; profile: Profile }
  | { ok: false; response: NextResponse }
> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Supabase is not configured. Add credentials to .env.local first." },
        { status: 503 }
      ),
    };
  }

  const { profile } = await getCurrentUserProfile();

  if (!profile) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Authentication required." }, { status: 401 }),
    };
  }

  if (!allowedRoles.includes(profile.role)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "You do not have permission for this action." },
        { status: 403 }
      ),
    };
  }

  return { ok: true, profile };
}
