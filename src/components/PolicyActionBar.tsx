"use client";

import { Download } from "lucide-react";
import type { PolicyDocSlug } from "@/lib/policy";

const FILE_NAMES: Record<PolicyDocSlug, string> = {
  policy: "EventsMadeEasy-Service-Policy.pdf",
  privacy: "EventsMadeEasy-Privacy-Policy.pdf",
  terms: "EventsMadeEasy-Terms-of-Service.pdf",
};

/**
 * Direct PDF download control displayed on public policy pages.
 */
export function PolicyActionBar({ docSlug }: { docSlug: PolicyDocSlug }) {
  const href = `/api/policy/pdf?doc=${encodeURIComponent(docSlug)}`;
  const filename = FILE_NAMES[docSlug];

  return (
    <div className="no-print flex items-center">
      <a
        href={href}
        download={filename}
        className="inline-flex items-center gap-2 rounded-xl bg-indigo-950 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-900"
      >
        <Download className="h-4 w-4" />
        Download PDF
      </a>
    </div>
  );
}
