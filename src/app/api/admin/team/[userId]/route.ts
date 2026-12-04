import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { userRoleSchema } from "@/lib/validators";

const updateRoleSchema = z.object({
  role: userRoleSchema,
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ userId: string }> }
) {
  const { userId } = await context.params;
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  if (userId === auth.profile.id) {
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
    .eq("id", userId)
    .select("id, full_name, email, role, created_at")
    .single();

  if (error || !profile) {
    return NextResponse.json(
      { error: error?.message || "Failed to update user role." },
      { status: 500 }
    );
  }

  return NextResponse.json({ profile });
}
