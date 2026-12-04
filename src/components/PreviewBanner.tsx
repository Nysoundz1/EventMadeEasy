import Link from "next/link";
import { Info } from "lucide-react";

export function PreviewBanner() {
  return (
    <div className="no-print border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            <strong>Preview Mode:</strong> Displaying sample showcase events.
            Connect your Supabase credentials in{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
              .env.local
            </code>{" "}
            and run{" "}
            <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
              001_initial_schema.sql
            </code>{" "}
            to enable live registrations, Kiosk mode, and Admin tools.
          </span>
        </div>
        <Link
          href="/admin/login"
          className="font-semibold text-amber-900 underline underline-offset-2 hover:text-indigo-900"
        >
          Setup Guide &rarr;
        </Link>
      </div>
    </div>
  );
}
