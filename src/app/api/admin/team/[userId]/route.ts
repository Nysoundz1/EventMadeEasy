import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiRole } from "@/lib/auth";
import { hasServiceRoleKey } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { userRoleSchema } from "@/lib/validators";

const updateRoleSchema = z.object({
  role: userRoleSchema,
});

const userIdSchema = z.string().uuid("Invalid team member identifier.");

export async function PATCH(
  request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const { userId } = await context.params;
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  const parsedId = userIdSchema.safeParse(userId);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: parsedId.error.issues[0]?.message || "Invalid user ID." },
      { status: 400 }
    );
  }

  if (parsedId.data === auth.profile.id) {
    return NextResponse.json(
      { error: "You cannot change your own admin role from this panel." },
      { status: 400 }
    );
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateRoleSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid role." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .update({ role: parsed.data.role })
    .eq("id", parsedId.data)
    .select("id, full_name, email, role, created_at")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to update user role." },
      { status: 500 }
    );
  }

  if (!profile) {
    return NextResponse.json(
      { error: "Team member not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ profile });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const { userId } = await context.params;
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  if (!hasServiceRoleKey()) {
    return NextResponse.json(
      { error: "Team removal requires server-side configuration." },
      { status: 503 }
    );
  }

  const parsedId = userIdSchema.safeParse(userId);
  if (!parsedId.success) {
    return NextResponse.json(
      { error: parsedId.error.issues[0]?.message || "Invalid user ID." },
      { status: 400 }
    );
  }

  if (parsedId.data === auth.profile.id) {
    return NextResponse.json(
      { error: "You cannot delete your own admin account." },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data: targetProfile } = await admin
    .from("profiles")
    .select("id")
    .eq("id", parsedId.data)
    .maybeSingle();

  if (!targetProfile) {
    return NextResponse.json(
      { error: "Team member not found." },
      { status: 404 }
    );
  }

  const { error: authDeleteErr } = await admin.auth.admin.deleteUser(
    parsedId.data
  );

  if (authDeleteErr) {
    if (/not found/i.test(authDeleteErr.message)) {
      const { error: profileDeleteErr } = await admin
        .from("profiles")
        .delete()
        .eq("id", parsedId.data);
      if (profileDeleteErr) {
        return NextResponse.json(
          { error: profileDeleteErr.message || "Failed to delete team member." },
          { status: 500 }
        );
      }
    } else {
      return NextResponse.json(
        { error: authDeleteErr.message || "Failed to delete team member." },
        { status: 500 }
      );
    }
  }

  return NextResponse.json({ ok: true, deletedId: parsedId.data });
}
