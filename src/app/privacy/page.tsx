import type { Metadata } from "next";
import { PolicyDocumentView } from "@/components/PolicyDocumentView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How EventsMadeEasy collects, protects, processes, and deletes attendee and organizer data under Ghana Data Protection Act, 2012 (Act 843).",
  alternates: {
    canonical: "/privacy",
  },
};

export default function PrivacyPolicyPage() {
  return <PolicyDocumentView activeSlug="privacy" />;
}
