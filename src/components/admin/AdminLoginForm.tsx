"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Lock,
  LogOut,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/BrandLogo";
import { createClient } from "@/lib/supabase/client";
import { sanitizeRedirectPath } from "@/lib/utils";

export function AdminLoginForm({
  configured,
  serviceKeyConfigured,
  needsFirstAdmin,
  unauthorizedError,
  nextPath,
}: {
  configured: boolean;
  serviceKeyConfigured: boolean;
  needsFirstAdmin: boolean;
  unauthorizedError: boolean;
  nextPath: string;
}) {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "bootstrap">(
    needsFirstAdmin ? "bootstrap" : "signin"
  );
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    unauthorizedError
      ? "Your signed-in account does not have an authorized admin, staff, or organizer profile."
      : null
  );

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMsg(error.message);
        toast.error(error.message);
        return;
      }

      toast.success("Signed in to EventWithNexGenDS Admin!");
      router.push(sanitizeRedirectPath(nextPath, "/admin"));
      router.refresh();
    } catch {
      setErrorMsg("Unable to sign in. Verify your Supabase configuration.");
    } finally {
      setLoading(false);
    }
  }

  async function handleBootstrapAdmin(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/bootstrap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || "Could not create initial admin account.";
        setErrorMsg(msg);
        toast.error(msg);
        return;
      }

      const supabase = createClient();
      const { error: signInErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInErr) {
        toast.success("Admin account created! Please sign in.");
        setMode("signin");
        return;
      }

      toast.success("First Admin created and signed in!");
      router.push("/admin");
      router.refresh();
    } catch {
      setErrorMsg("Network error creating admin account.");
    } finally {
      setLoading(false);
    }
  }

  async function handleSignOut() {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      setErrorMsg(null);
      toast.success("Signed out.");
      router.replace("/admin/login");
      router.refresh();
    } catch {
      toast.error("Failed to sign out.");
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-950"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Public Website
        </Link>

        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <div className="space-y-3">
            <BrandLogo variant="light" compact />
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                Admin &amp; Staff Portal
              </h1>
              <p className="text-xs text-slate-500">
                {mode === "bootstrap"
                  ? "One-time setup for your first Admin account"
                  : "Sign in with your EventWithNexGenDS team account"}
              </p>
            </div>
          </div>

          {!configured && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Sign-In Temporarily Unavailable
              </div>
              <p className="mt-1 leading-relaxed text-amber-900">
                The database connection is not yet configured for this
                deployment environment.
              </p>
            </div>
          )}

          {configured && !serviceKeyConfigured && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-950">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-amber-600" />
                Partial Server Configuration
              </div>
              <p className="mt-1 leading-relaxed text-amber-900">
                First-time admin provisioning and server management actions
                require full server credentials.
              </p>
            </div>
          )}

          {needsFirstAdmin && configured && serviceKeyConfigured && (
            <div className="mt-5 grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMode("bootstrap")}
                className={`rounded-lg py-2 transition ${
                  mode === "bootstrap"
                    ? "bg-white text-indigo-950 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                First-Time Admin Setup
              </button>
              <button
                type="button"
                onClick={() => setMode("signin")}
                className={`rounded-lg py-2 transition ${
                  mode === "signin"
                    ? "bg-white text-indigo-950 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Sign In
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="mt-5 space-y-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
              <p>{errorMsg}</p>
              {unauthorizedError && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 font-semibold text-rose-900 underline"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign out and switch account
                </button>
              )}
            </div>
          )}

          {mode === "bootstrap" && needsFirstAdmin && serviceKeyConfigured ? (
            <form onSubmit={handleBootstrapAdmin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-fullname"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Full Name
                </label>
                <input
                  id="admin-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Kwame Boateng"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Admin Email Address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@madeevent.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password (min 8 characters)
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !configured}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <UserPlus className="h-4 w-4" />
                )}
                Create First Admin &amp; Enter Console
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email Address
                </label>
                <input
                  id="admin-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@madeevent.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Password
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !configured}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-indigo-900 disabled:opacity-50"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Lock className="h-4 w-4" />
                )}
                Sign In to Console
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
