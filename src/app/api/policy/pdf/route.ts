import { NextResponse } from "next/server";
import { getPublicContactInfo, getSiteUrl } from "@/lib/env";
import { buildPolicyPdfBuffer } from "@/lib/pdf";
import { getPolicyDocuments, type PolicyDocSlug } from "@/lib/policy";

const VALID_SLUGS: Record<string, PolicyDocSlug> = {
  policy: "policy",
  privacy: "privacy",
  terms: "terms",
};

const FILE_NAMES: Record<PolicyDocSlug, string> = {
  policy: "EventsMadeEasy-Service-Policy.pdf",
  privacy: "EventsMadeEasy-Privacy-Policy.pdf",
  terms: "EventsMadeEasy-Terms-of-Service.pdf",
};

/**
 * Generates and downloads a formatted A4 PDF version of EventsMadeEasy policy documents.
 */
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const rawDoc = (searchParams.get("doc") || "policy").toLowerCase().trim();
  const slug = VALID_SLUGS[rawDoc];

  if (!slug) {
    return NextResponse.json(
      { error: "Invalid policy document requested." },
      { status: 400 }
    );
  }

  const docs = getPolicyDocuments();
  const contact = getPublicContactInfo();
  const siteUrl = getSiteUrl();
  const pdfBuffer = buildPolicyPdfBuffer(docs[slug], {
    siteUrl,
    email: contact.email,
    phone: contact.phone,
    location: contact.location,
  });
  const filename = FILE_NAMES[slug];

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
