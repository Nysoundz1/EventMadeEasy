"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  BookOpenCheck,
  CalendarCheck2,
  CalendarDays,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  UserCog,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";

export function AdminShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems = [
    {
      label: "Overview",
      href: "/admin",
      icon: LayoutDashboard,
      exact: true,
      roles: ["admin", "staff", "organizer"],
    },
    {
      label: "Events Manager",
      href: "/admin/events",
      icon: CalendarDays,
      exact: false,
      roles: ["admin", "staff", "organizer"],
    },
    {
      label: "Booking Inquiries",
      href: "/admin/bookings",
      icon: BookOpenCheck,
      exact: false,
      roles: ["admin"],
    },
    {
      label: "Team & Roles",
      href: "/admin/team",
      icon: UserCog,
      exact: false,
      roles: ["admin"],
    },
  ].filter((item) => item.roles.includes(profile.role));

  async function handleSignOut() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success("Signed out.");
      router.push("/admin/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out.");
    }
  }

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between bg-indigo-950 p-5 text-white">
      <div>
        <Link href="/admin" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
            <CalendarCheck2 className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight">
              EventMadeEasy
            </span>
            <span className="block text-[11px] font-medium text-indigo-300">
              Operations Console
            </span>
          </div>
        </Link>

        <nav className="mt-8 space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setSidebarOpen(false)}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-white/15 text-white shadow-xs"
                    : "text-indigo-200 hover:bg-white/10 hover:text-white"
                )}
              >
                <Icon className="h-4 w-4 text-emerald-400" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-8 border-t border-white/10 pt-5">
          <Link
            href="/"
            className="flex items-center justify-between rounded-xl px-3.5 py-2 text-xs font-medium text-indigo-200 hover:bg-white/10 hover:text-white"
          >
            <span>View Public Website</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="flex items-center gap-2.5 rounded-xl bg-white/5 p-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-300">
            <Shield className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">
              {profile.full_name || profile.email || "Team Member"}
            </p>
            <p className="text-[11px] font-medium uppercase tracking-wider text-emerald-400">
              {profile.role}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-indigo-100 transition hover:bg-white/10"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden w-64 shrink-0 lg:block">
        <div className="sticky top-0 h-screen">{SidebarContent}</div>
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setSidebarOpen(false)}
          />
          <div className="relative z-10 w-68 max-w-full">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="absolute top-4 right-4 rounded-lg p-1.5 text-white/70 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
            className="rounded-lg border border-slate-200 p-2 text-slate-700"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="text-sm font-bold text-indigo-950">
            EventMadeEasy Admin
          </span>
          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-indigo-800">
            {profile.role}
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
