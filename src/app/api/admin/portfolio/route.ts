import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/auth";
import { parsePortfolioRequestPayload } from "@/lib/portfolio-api";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  const supabase = await createClient();
  const { data: items, error } = await supabase
    .from("portfolio_items")
    .select("*")
    .order("display_order", { ascending: true })
    .order("event_date", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Failed to load portfolio items." },
      { status: 500 }
    );
  }

  return NextResponse.json({ items: items ?? [] });
}

export async function POST(request: Request) {
  const auth = await requireApiRole(["admin"]);
  if (!auth.ok) return auth.response;

  const parsed = await parsePortfolioRequestPayload(request);
  if (!parsed.ok) return parsed.response;

  const supabase = await createClient();
  const { data: existingSlug } = await supabase
    .from("portfolio_items")
    .select("id")
    .eq("slug", parsed.slug)
    .maybeSingle();

  const finalSlug = existingSlug
    ? `${parsed.slug}-${Math.floor(100 + Math.random() * 900)}`
    : parsed.slug;

  const { data: item, error } = await supabase
    .from("portfolio_items")
    .insert({
      ...parsed.record,
      slug: finalSlug,
      created_by: auth.profile.id,
    })
    .select("*")
    .single();

  if (error || !item) {
    return NextResponse.json(
      { error: error?.message || "Failed to create portfolio item." },
      { status: 500 }
    );
  }

  return NextResponse.json({ item }, { status: 201 });
}
