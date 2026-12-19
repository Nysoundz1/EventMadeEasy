import { NextResponse } from "next/server";
import { getAdminEventById } from "@/lib/admin-events";
import { requireApiRole } from "@/lib/auth";
import { getPublicContactInfo, getSiteUrl } from "@/lib/env";
import { buildEventQrPosterPdfBuffer } from "@/lib/event-qr-pdf";
import { isUuid } from "@/lib/utils";

/**
 * Generates and downloads a print-ready A4 PDF QR registration poster for an event.
 */
export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await requireApiRole(["admin", "staff", "organizer"]);
  if (!auth.ok) return auth.response;

  if (!isUuid(id)) {
    return NextResponse.json({ error: "Invalid event ID." }, { status: 400 });
  }

  const event = await getAdminEventById(id, auth.profile);
  if (!event) {
    return NextResponse.json({ error: "Event not found." }, { status: 404 });
  }

  const { searchParams } = new URL(request.url);
  const rawCta = searchParams.get("cta")?.trim();
  const ctaHeadline = rawCta ? rawCta.slice(0, 90) : undefined;
  const showSteps = searchParams.get("steps") !== "0";

  const siteUrl = getSiteUrl();
  const contact = getPublicContactInfo();
  const eventUrl = `${siteUrl}/events/${event.slug}`;

  const pdfBuffer = buildEventQrPosterPdfBuffer({
    event,
    eventUrl,
    supportPhone: contact.phone,
    supportEmail: contact.email,
    ctaHeadline,
    showSteps,
  });

  const safeSlug = event.slug.replace(/[^a-z0-9-_]/gi, "-") || "event";
  const filename = `${safeSlug}-qr-poster.pdf`;

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(pdfBuffer.length),
      "Cache-Control": "no-store",
    },
  });
}
