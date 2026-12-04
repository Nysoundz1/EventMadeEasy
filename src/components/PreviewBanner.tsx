import { Info } from "lucide-react";

export function PreviewBanner() {
  return (
    <div className="no-print border-b border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs text-amber-950">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2">
        <Info className="h-4 w-4 shrink-0 text-amber-600" />
        <span>
          <strong>Database Not Connected:</strong> Configure{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
            NEXT_PUBLIC_SUPABASE_URL
          </code>{" "}
          and{" "}
          <code className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[11px]">
            NEXT_PUBLIC_SUPABASE_ANON_KEY
          </code>{" "}
          in your environment to load live events and accept registrations.
        </span>
      </div>
    </div>
  );
}
