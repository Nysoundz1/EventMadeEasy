import type { Metadata } from "next";
import { PolicyDocumentView } from "@/components/PolicyDocumentView";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Service & Booking Policy",
  description:
    "EventsMadeEasy client engagement terms: 50% booking deposit, 7+ days free rescheduling, hardware custody, SMS sender policies, and data protection.",
  alternates: {
    canonical: "/policy",
  },
};

export default function ServicePolicyPage() {
  return <PolicyDocumentView activeSlug="policy" />;
}
