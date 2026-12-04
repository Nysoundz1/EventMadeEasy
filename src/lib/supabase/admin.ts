import { createClient } from "@supabase/supabase-js";

/**
 * Service-role Supabase client for trusted server-side routes only:
 * - Kiosk API routes after verifying the signed HttpOnly kiosk cookie
 * - Public registration / booking API routes enforcing capacity & duplicate checks
 * Never import this file into Client Components.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY for server admin operations."
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
