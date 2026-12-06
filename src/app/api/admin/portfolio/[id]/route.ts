import { NextResponse } from "next/server";
import { z } from "zod";
import { requireApiRole } from "@/lib/auth";
import { parsePortfolioRequestPayload } from "@/lib/portfolio-api";
import { createClient } from "@/lib/supabase/server";

const uuidSchema = z.string().uuid("Invalid portfolio item identifier.");

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid portfolio item identifier." },
      { status: 400 }
    );
  }

  const parsed = await parsePortfolioRequestPayload(request);
  if (!parsed.ok) return parsed.response;

  const supabase = await createClient();
  const { data: item, error } = await supabase
    .from("portfolio_items")
    .update(parsed.record)
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "Another portfolio entry already uses that URL slug." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: error.message || "Failed to update portfolio item." },
      { status: 500 }
    );
  }

  if (!item) {
    return NextResponse.json(
      { error: "Portfolio item not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ item });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  if (!uuidSchema.safeParse(id).success) {
    return NextResponse.json(
      { error: "Invalid portfolio item identifier." },
      { status: 400 }
    );
  }

  const supabase = await createClient();
  const { data: deleted, error } = await supabase
    .from("portfolio_items")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to delete portfolio item." },
      { status: 500 }
    );
  }

  if (!deleted) {
    return NextResponse.json(
      { error: "Portfolio item not found." },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true });
}
