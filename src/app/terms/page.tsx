import type { Metadata } from "next";
import { PolicyDocumentView } from "@/components/PolicyDocumentView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms governing public event registrations, organizer usage, onsite check-in hardware, portfolio rights, and platform liability on EventsMadeEasy.",
  alternates: {
    canonical: "/terms",
  },
};

export default function TermsOfServicePage() {
  return <PolicyDocumentView activeSlug="terms" />;
}
