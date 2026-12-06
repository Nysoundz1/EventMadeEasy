import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { hasServiceRoleKey, isSupabaseConfigured } from "@/lib/env";
import type { PublicEvent, PublicPortfolioItem } from "@/types/database";

const PUBLIC_EVENT_COLUMNS =
  "id, slug, title, category, description, venue, start_date, end_date, banner_url, capacity, is_published, status, created_at";

async function attachSafeAggregateCounts(
  events: PublicEvent[]
): Promise<PublicEvent[]> {
  if (!hasServiceRoleKey() || events.length === 0) {
    return events;
  }

  try {
    const admin = createAdminClient();
    const eventIds = events.map((e) => e.id);
    const { data: rows } = await admin
      .from("participants")
      .select("event_id, checked_in")
      .in("event_id", eventIds);

    if (!rows) return events;

    const counts = new Map<string, { registered: number; checkedIn: number }>();
    for (const row of rows) {
      const current = counts.get(row.event_id) || { registered: 0, checkedIn: 0 };
      current.registered += 1;
      if (row.checked_in) current.checkedIn += 1;
      counts.set(row.event_id, current);
    }

    return events.map((e) => {
      const stats = counts.get(e.id);
      return {
        ...e,
        registered_count: stats?.registered ?? 0,
        checked_in_count: stats?.checkedIn ?? 0,
      };
    });
  } catch {
    return events;
  }
}

export async function getPublicEvents(): Promise<{
  events: PublicEvent[];
  isSamplePreview: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return {
      events: [],
      isSamplePreview: true,
    };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("events")
      .select(PUBLIC_EVENT_COLUMNS)
      .eq("is_published", true)
      .order("start_date", { ascending: true });

    if (error || !data) {
      return { events: [], isSamplePreview: false };
    }

    const enriched = await attachSafeAggregateCounts(data as PublicEvent[]);
    return { events: enriched, isSamplePreview: false };
  } catch {
    return { events: [], isSamplePreview: false };
  }
}

export async function getPublicEventBySlug(slug: string): Promise<{
  event: PublicEvent | null;
  isSamplePreview: boolean;
}> {
  if (!isSupabaseConfigured()) {
    return { event: null, isSamplePreview: true };
  }

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("events")
      .select(PUBLIC_EVENT_COLUMNS)
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();

    if (error || !data) {
      return { event: null, isSamplePreview: false };
    }

    const [enriched] = await attachSafeAggregateCounts([data as PublicEvent]);
    return { event: enriched, isSamplePreview: false };
  } catch {
    return { event: null, isSamplePreview: false };
  }
}

const PUBLIC_PORTFOLIO_COLUMNS =
  "id, slug, entry_type, title, category, client_name, venue, event_date, summary, story, impact_highlights, services_delivered, cover_image_url, gallery_urls, video_url, is_featured, is_published, display_order, created_at";

export const getPublicPortfolioItems = cache(
  async (): Promise<{ items: PublicPortfolioItem[] }> => {
    if (!isSupabaseConfigured()) {
      return { items: [] };
    }

    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("portfolio_items")
        .select(PUBLIC_PORTFOLIO_COLUMNS)
        .eq("is_published", true)
        .order("is_featured", { ascending: false })
        .order("display_order", { ascending: true })
        .order("event_date", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      if (error || !data) {
        return { items: [] };
      }

      return { items: data as PublicPortfolioItem[] };
    } catch {
      return { items: [] };
    }
  }
);

export async function getFeaturedPortfolioItems(
  limit = 4
): Promise<PublicPortfolioItem[]> {
  const { items } = await getPublicPortfolioItems();
  const featured = items.filter((item) => item.is_featured);
  if (featured.length > 0) {
    return featured.slice(0, limit);
  }
  return items.slice(0, limit);
}

export const getPublicPortfolioItemBySlug = cache(
  async (slug: string): Promise<PublicPortfolioItem | null> => {
    if (!isSupabaseConfigured()) {
      return null;
    }

    try {
      const supabase = await createClient();
      const { data, error } = await supabase
        .from("portfolio_items")
        .select(PUBLIC_PORTFOLIO_COLUMNS)
        .eq("slug", slug)
        .eq("is_published", true)
        .maybeSingle();

      if (error || !data) {
        return null;
      }

      return data as PublicPortfolioItem;
    } catch {
      return null;
    }
  }
);
