import { NextResponse } from "next/server";
import { slugify } from "@/lib/utils";
import { adminPortfolioSchema } from "@/lib/validators";

/** Parse and validate an admin portfolio JSON request into a database row payload. */
export async function parsePortfolioRequestPayload(request: Request): Promise<
  | {
      ok: true;
      slug: string;
      record: {
        entry_type: "event" | "portfolio";
        title: string;
        slug: string;
        category: string;
        client_name: string;
        venue: string;
        event_date: string | null;
        summary: string;
        story: string;
        impact_highlights: string[];
        services_delivered: string[];
        cover_image_url: string | null;
        gallery_urls: string[];
        video_url: string | null;
        is_featured: boolean;
        is_published: boolean;
        display_order: number;
      };
    }
  | { ok: false; response: NextResponse }
> {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      ),
    };
  }

  const bodyObj =
    typeof rawBody === "object" && rawBody !== null
      ? (rawBody as Record<string, unknown>)
      : {};

  const normalizedSlug =
    typeof bodyObj.slug === "string" && bodyObj.slug.trim()
      ? slugify(bodyObj.slug)
      : typeof bodyObj.title === "string"
        ? slugify(bodyObj.title)
        : "";

  const parsed = adminPortfolioSchema.safeParse({
    ...bodyObj,
    slug: normalizedSlug,
  });

  if (!parsed.success) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message || "Invalid portfolio item details.",
          issues: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      ),
    };
  }

  const data = parsed.data;
  return {
    ok: true,
    slug: data.slug,
    record: {
      entry_type: data.entryType,
      title: data.title,
      slug: data.slug,
      category: data.category,
      client_name: data.clientName,
      venue: data.venue,
      event_date: data.eventDate || null,
      summary: data.summary,
      story: data.story,
      impact_highlights: data.impactHighlights,
      services_delivered: data.servicesDelivered,
      cover_image_url: data.coverImageUrl || null,
      gallery_urls: data.galleryUrls,
      video_url: data.videoUrl || null,
      is_featured: data.isFeatured,
      is_published: data.isPublished,
      display_order: data.displayOrder,
    },
  };
}
