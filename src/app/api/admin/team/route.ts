import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createTeamMemberSchema } from "@/lib/validators";

export async function POST(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      { error: "Team provisioning requires server-side configuration." },
      { status: 503 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = createTeamMemberSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid member details." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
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
    const message = createErr?.message || "Could not create team member.";
    const status = /already|exists|registered/i.test(message) ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }

  const { data: profile, error: profileErr } = await admin
    .from("profiles")
    .upsert(
      {
        id: created.user.id,
        full_name: parsed.data.fullName,
        email,
        role: parsed.data.role,
      },
      { onConflict: "id" }
    )
    .select("id, full_name, email, role, created_at")
    .single();

  if (profileErr || !profile) {
    await admin.auth.admin.deleteUser(created.user.id).catch(() => undefined);
    return NextResponse.json(
      { error: "Failed to assign role for the new team member." },
      { status: 500 }
    );
  }

  return NextResponse.json({ profile }, { status: 201 });
}
