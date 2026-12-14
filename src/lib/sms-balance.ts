import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import {
  fetchLiveSmsBalance,
  parseArkeselBalancePayload,
  type SmsBalanceInfo,
} from "@/lib/sms";
import { createAdminClient } from "@/lib/supabase/admin";

/**
 * Fetches live SMS balance for System Admins, falling back to the most recent
 * Arkesel balance recorded in `sms_logs` if the live provider call fails.
 */
export async function getAdminSmsBalance(): Promise<SmsBalanceInfo> {
  const live = await fetchLiveSmsBalance();
  if (live.status !== "error" || live.provider !== "arkesel") {
    return live;
  }

  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return live;
  }

  try {
    const admin = createAdminClient();
    const { data: rows } = await admin
      .from("sms_logs")
      .select("sent_at, provider_response")
      .eq("provider", "arkesel")
      .in("status", ["sent"])
      .order("sent_at", { ascending: false })
      .limit(10);

    for (const row of rows || []) {
      if (!row.provider_response || typeof row.provider_response !== "object") {
        continue;
      }
      const parsed = parseArkeselBalancePayload(
        row.provider_response as Record<string, unknown>
      );
      if (parsed.smsCredits !== null || parsed.mainBalance !== null) {
        return {
          provider: "arkesel",
          status: "cached",
          smsCredits: parsed.smsCredits,
          mainBalance: parsed.mainBalance,
          checkedAt: row.sent_at,
          error: live.error,
        };
      }
    }
  } catch {
    // Preserve original live error status if fallback query fails
  }

  return live;
}
