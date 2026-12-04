import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { bookingStatusSchema } from "@/lib/validators";

const updateSchema = z.object({
  status: bookingStatusSchema,
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid booking status." }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: booking, error } = await supabase
    .from("booking_inquiries")
    .update({ status: parsed.data.status })
    .eq("id", id)
    .select("*")
    .single();

  if (error || !booking) {
    return NextResponse.json(
      { error: error?.message || "Failed to update booking inquiry." },
      { status: 500 }
    );
  }

  return NextResponse.json({ booking });
}
