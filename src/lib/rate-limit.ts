import { NextResponse } from "next/server";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function getClientIp(request: Request): string {
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp.replace(/[^a-zA-Z0-9.:_-]/g, "").slice(0, 64) || "unknown";
  }
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) {
    return forwarded.replace(/[^a-zA-Z0-9.:_-]/g, "").slice(0, 64) || "unknown";
  }
  return "unknown";
}

// Local-process fallback only when Supabase RPC cannot be reached
const fallbackStore = new Map<
  string,
  { attempts: number; windowStart: number; blockedUntil: number }
>();

function fallbackRateLimit(options: {
  key: string;
  action: "check" | "hit" | "consume" | "reset";
  maxAttempts: number;
  windowSeconds: number;
  blockSeconds: number;
}): RateLimitResult {
  const now = Date.now();
  const windowMs = options.windowSeconds * 1000;
  const blockMs = options.blockSeconds * 1000;

  if (options.action === "reset") {
    fallbackStore.delete(options.key);
    return { allowed: true, remaining: options.maxAttempts, retryAfterSeconds: 0 };
  }

  let entry = fallbackStore.get(options.key);
  if (
    entry &&
    ((entry.blockedUntil > 0 && entry.blockedUntil <= now) ||
      (entry.blockedUntil === 0 && entry.windowStart + windowMs <= now))
  ) {
    fallbackStore.delete(options.key);
    entry = undefined;
  }

  if (options.action === "check") {
    if (!entry) {
      return { allowed: true, remaining: options.maxAttempts, retryAfterSeconds: 0 };
    }
    if (entry.blockedUntil > now) {
      return {
        allowed: false,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((entry.blockedUntil - now) / 1000)),
      };
    }
    const allowed = entry.attempts < options.maxAttempts;
    return {
      allowed,
      remaining: Math.max(0, options.maxAttempts - entry.attempts),
      retryAfterSeconds: allowed
        ? 0
        : Math.max(1, Math.ceil((entry.windowStart + windowMs - now) / 1000)),
    };
  }

  if (!entry) {
    entry = { attempts: 1, windowStart: now, blockedUntil: 0 };
  } else if (entry.blockedUntil > now) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((entry.blockedUntil - now) / 1000)),
    };
  } else {
    entry.attempts += 1;
  }

  const exceeded =
    options.action === "hit"
      ? entry.attempts >= options.maxAttempts
      : entry.attempts > options.maxAttempts;

  if (exceeded && blockMs > 0) {
    entry.blockedUntil = now + blockMs;
  }

  fallbackStore.set(options.key, entry);

  if (exceeded) {
    const until =
      entry.blockedUntil > now ? entry.blockedUntil : entry.windowStart + windowMs;
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((until - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, options.maxAttempts - entry.attempts),
    retryAfterSeconds: 0,
  };
}

export async function rateLimitAction(options: {
  key: string;
  action: "check" | "hit" | "consume" | "reset";
  maxAttempts: number;
  windowSeconds: number;
  blockSeconds?: number;
}): Promise<RateLimitResult> {
  const blockSeconds = options.blockSeconds ?? 0;

  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return fallbackRateLimit({ ...options, blockSeconds });
  }

  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("rate_limit_action", {
      p_key: options.key,
      p_action: options.action,
      p_max_attempts: options.maxAttempts,
      p_window_seconds: options.windowSeconds,
      p_block_seconds: blockSeconds,
    });

    const row = Array.isArray(data) ? data[0] : data;
    if (error || !row || typeof row.allowed !== "boolean") {
      return fallbackRateLimit({ ...options, blockSeconds });
    }

    return {
      allowed: row.allowed,
      remaining: Number(row.remaining ?? 0),
      retryAfterSeconds: Number(row.retry_after_seconds ?? 0),
    };
  } catch {
    return fallbackRateLimit({ ...options, blockSeconds });
  }
}

export function tooManyRequestsResponse(
  message: string,
  retryAfterSeconds: number
): NextResponse {
  const retry = Math.max(1, retryAfterSeconds);
  return NextResponse.json(
    { error: message, retryAfterSeconds: retry },
    {
      status: 429,
      headers: {
        "Retry-After": String(retry),
      },
    }
  );
}
