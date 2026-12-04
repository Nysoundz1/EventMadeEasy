import Link from "next/link";
import { BrandLogo } from "@/components/BrandLogo";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <BrandLogo variant="light" />
      <h1 className="mt-5 text-3xl font-bold tracking-tight text-indigo-950">
        Page Not Found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The event or dashboard page you are looking for does not exist or may
        have been unpublished.
      </p>
      <div className="mt-6 flex gap-3">
        <Link
          href="/"
          className="rounded-xl bg-indigo-950 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-900"
        >
          Go Home
        </Link>
        <Link
          href="/events"
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Browse Events
        </Link>
      </div>
    </div>
  );
}
