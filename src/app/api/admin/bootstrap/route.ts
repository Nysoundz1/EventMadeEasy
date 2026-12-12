import { NextResponse } from "next/server";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import {
  getClientIp,
  rateLimitAction,
  tooManyRequestsResponse,
} from "@/lib/rate-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { bootstrapAdminSchema } from "@/lib/validators";

export async function POST(request: Request) {
  if (!isSupabaseConfigured() || !hasServiceRoleKey()) {
    return NextResponse.json(
      {
        error: "Admin bootstrap requires server-side database configuration.",
      },
      { status: 503 }
    );
  }

  const ipLimit = await rateLimitAction({
    key: `bootstrap:ip:${getClientIp(request)}`,
    action: "consume",
    maxAttempts: 10,
    windowSeconds: 900,
    blockSeconds: 900,
  });
  if (!ipLimit.allowed) {
    return tooManyRequestsResponse(
      "Too many setup attempts. Please try again later.",
      ipLimit.retryAfterSeconds
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = bootstrapAdminSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid admin details." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  // Permanently lock bootstrap once at least one admin exists
  const { count: existingAdminCount, error: countErr } = await admin
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin");

  if (countErr) {
    return NextResponse.json(
      { error: "Unable to verify admin setup status." },
      { status: 500 }
    );
  }

  if ((existingAdminCount ?? 0) > 0) {
    return NextResponse.json(
      {
        error:
          "An administrator already exists. First-time setup is permanently locked.",
      },
      { status: 403 }
    );
  }

  const email = parsed.data.email.toLowerCase();

  const { data: created, error: createErr } = await admin.auth.admin.createUser(
    {
      email,
      password: parsed.data.password,
      email_confirm: true,
      user_metadata: {
        full_name: parsed.data.fullName,
      },
    }
  );

  if (createErr || !created.user) {
    return NextResponse.json(
      { error: createErr?.message || "Could not create admin auth account." },
      { status: 400 }
    );
  }

  const { error: profileErr } = await admin.from("profiles").upsert(
    {
      id: created.user.id,
      full_name: parsed.data.fullName,
      email,
      role: "admin",
    },
    { onConflict: "id" }
  );

  if (profileErr) {
    return NextResponse.json(
      { error: "Created auth user, but failed to assign admin role." },
      { status: 500 }
    );
  }

  return NextResponse.json({ ok: true, email }, { status: 201 });
}
