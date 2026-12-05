"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Delete,
  Loader2,
  Lock,
  LogOut,
  MessageSquareText,
  Phone,
  Tablet,
  Ticket,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatPhoneDisplay } from "@/lib/phone";
import { cn, formatEventDateRange } from "@/lib/utils";
import type { EventStatus } from "@/types/database";

interface KioskEventInfo {
  id: string;
  slug: string;
  title: string;
  category: string;
  venue: string;
  start_date: string;
  end_date: string;
  capacity: number;
  status: EventStatus;
}

interface KioskParticipant {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  organization: string | null;
  ticket_code: string;
  registration_source: string;
  checked_in: boolean;
  checked_in_at: string | null;
  welcome_sms_sent: boolean;
}

interface WalkInSuccessState {
  fullName: string;
  ticketCode: string;
  smsStatus: string;
}

export function KioskShell({
  event,
  initialUnlocked,
}: {
  event: KioskEventInfo;
  initialUnlocked: boolean;
}) {
  const router = useRouter();
  const [unlocked, setUnlocked] = useState(initialUnlocked);
  const [pinInput, setPinInput] = useState("");
  const [unlocking, setUnlocking] = useState(false);

  const [mode, setMode] = useState<"walkin" | "express">("walkin");
  const [stats, setStats] = useState({
    registeredCount: 0,
    checkedInCount: 0,
    capacity: event.capacity,
  });
  const [participants, setParticipants] = useState<KioskParticipant[]>([]);
  const [loadingState, setLoadingState] = useState(initialUnlocked);

  // Walk-in form state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [organization, setOrganization] = useState("");
  const [overrideCapacity, setOverrideCapacity] = useState(false);
  const [submittingWalkIn, setSubmittingWalkIn] = useState(false);
  const [walkInSuccess, setWalkInSuccess] = useState<WalkInSuccessState | null>(
    null
  );
  const [preRegisteredPrompt, setPreRegisteredPrompt] =
    useState<KioskParticipant | null>(null);

  // Express check-in state
  const [lookupName, setLookupName] = useState("");
  const [lookupPhone, setLookupPhone] = useState("");
  const [checkingInId, setCheckingInId] = useState<string | null>(null);
  const [expressNotice, setExpressNotice] = useState<{
    type: "multiple" | "not_found";
    message: string;
    name: string;
    phone: string;
  } | null>(null);

  // Exit Kiosk modal state
  const [exitModalOpen, setExitModalOpen] = useState(false);
  const [exitPin, setExitPin] = useState("");
  const [exiting, setExiting] = useState(false);

  const fetchState = useCallback(
    async (nameVal = "", phoneVal = "") => {
      if (!unlocked) return;
      try {
        const url = new URL(
          `/api/kiosk/${event.id}/state`,
          window.location.origin
        );
        if (nameVal.trim()) url.searchParams.set("name", nameVal.trim());
        if (phoneVal.trim()) url.searchParams.set("phone", phoneVal.trim());
        const res = await fetch(url.toString(), { cache: "no-store" });

        if (res.status === 401) {
          setUnlocked(false);
          return;
        }
        if (!res.ok) return;

        const data = await res.json();
        setStats(data.stats);
        setParticipants(data.participants || []);
      } catch {
        // Keep current state on brief network glitch
      } finally {
        setLoadingState(false);
      }
    },
    [event.id, unlocked]
  );

  useEffect(() => {
    if (!unlocked) return;
    let active = true;

    async function syncKiosk() {
      try {
        const url = new URL(
          `/api/kiosk/${event.id}/state`,
          window.location.origin
        );
        if (lookupName.trim()) url.searchParams.set("name", lookupName.trim());
        if (lookupPhone.trim()) {
          url.searchParams.set("phone", lookupPhone.trim());
        }
        const res = await fetch(url.toString(), { cache: "no-store" });
        if (!active) return;

        if (res.status === 401) {
          setUnlocked(false);
          return;
        }
        if (!res.ok) return;

        const data = await res.json();
        if (!active) return;
        setStats(data.stats);
        setParticipants(data.participants || []);
      } catch {
        // Keep current state on brief network glitch
      } finally {
        if (active) setLoadingState(false);
      }
    }

    const hasFilters = Boolean(lookupName.trim() || lookupPhone.trim());
    const debounce = setTimeout(() => {
      void syncKiosk();
    }, hasFilters ? 180 : 0);

    const interval = setInterval(() => {
      void syncKiosk();
    }, 15000);

    return () => {
      active = false;
      clearTimeout(debounce);
      clearInterval(interval);
    };
  }, [event.id, unlocked, lookupName, lookupPhone]);

  // Auto-reset walk-in confirmation after 3 seconds
  useEffect(() => {
    if (!walkInSuccess) return;
    const timer = setTimeout(() => {
      setWalkInSuccess(null);
    }, 3000);
    return () => clearTimeout(timer);
  }, [walkInSuccess]);

  async function handleUnlock(e?: React.FormEvent) {
    e?.preventDefault();
    if (pinInput.length < 4) {
      toast.error("Enter the 4–6 digit Kiosk PIN.");
      return;
    }

    setUnlocking(true);
    try {
      const res = await fetch("/api/kiosk/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id, pin: pinInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Invalid Kiosk PIN.");
        setPinInput("");
        return;
      }

      setUnlocked(true);
      setPinInput("");
      toast.success("Kiosk unlocked!");
    } catch {
      toast.error("Network error unlocking Kiosk.");
    } finally {
      setUnlocking(false);
    }
  }

  async function handleExitKiosk(e: React.FormEvent) {
    e.preventDefault();
    setExiting(true);
    try {
      const res = await fetch("/api/kiosk/auth", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ eventId: event.id, pin: exitPin }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Incorrect PIN.");
        return;
      }

      setExitModalOpen(false);
      setExitPin("");
      setUnlocked(false);
      toast.success("Kiosk locked.");
      router.push("/admin/events");
    } catch {
      toast.error("Failed to exit Kiosk.");
    } finally {
      setExiting(false);
    }
  }

  async function handleWalkInSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPreRegisteredPrompt(null);
    setSubmittingWalkIn(true);

    try {
      const res = await fetch(`/api/kiosk/${event.id}/walkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          phone,
          email,
          organization,
          overrideCapacity,
        }),
      });
      const data = await res.json();

      if (res.status === 409 && data.code === "PRE_REGISTERED_EXISTS") {
        setPreRegisteredPrompt(data.participant);
        toast.info("Guest is already pre-registered!");
        return;
      }

      if (!res.ok) {
        toast.error(data.error || "Walk-in registration failed.");
        return;
      }

      setWalkInSuccess({
        fullName: data.participant.full_name,
        ticketCode: data.participant.ticket_code,
        smsStatus: data.smsResult?.status || "sent",
      });

      setFullName("");
      setPhone("");
      setEmail("");
      setOrganization("");
      setOverrideCapacity(false);
      fetchState(lookupName, lookupPhone);
    } catch {
      toast.error("Network error during walk-in check-in.");
    } finally {
      setSubmittingWalkIn(false);
    }
  }

  async function handleCheckIn(payload: {
    participantId?: string;
    fullName?: string;
    phone?: string;
  }) {
    setExpressNotice(null);
    setCheckingInId(payload.participantId || "direct-lookup");
    try {
      const res = await fetch(`/api/kiosk/${event.id}/checkin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (res.status === 404 && data.code === "NOT_FOUND" && !payload.participantId) {
        setExpressNotice({
          type: "not_found",
          message: data.error || "No matching pre-registered guest found.",
          name: lookupName.trim(),
          phone: lookupPhone.trim(),
        });
        toast.info("Not pre-registered yet. You can switch to Walk-In below.");
        return;
      }

      if (res.status === 409 && data.code === "MULTIPLE_MATCHES") {
        setExpressNotice({
          type: "multiple",
          message:
            data.error ||
            "Multiple guests match. Tap Check In next to the right person below.",
          name: lookupName.trim(),
          phone: lookupPhone.trim(),
        });
        toast.info("Multiple matching guests found — pick one below.");
        fetchState(lookupName, lookupPhone);
        return;
      }

      if (!res.ok) {
        toast.error(data.error || "Check-in failed.");
        return;
      }

      if (data.alreadyCheckedIn) {
        toast.info(
          `${data.participant.full_name} was already checked in (${data.participant.ticket_code}).`
        );
      } else {
        const smsNote =
          data.smsResult?.status === "mocked"
            ? " Welcome SMS logged (mock)."
            : data.smsResult?.status === "queued"
              ? " Welcome SMS queued."
              : data.smsResult
                ? " Welcome SMS sent."
                : "";
        toast.success(`Checked in ${data.participant.full_name}!${smsNote}`);
      }

      setPreRegisteredPrompt(null);
      setExpressNotice(null);
      setLookupName("");
      setLookupPhone("");
      setFullName("");
      setPhone("");
      setEmail("");
      setOrganization("");
      fetchState("", "");
    } catch {
      toast.error("Network error during check-in.");
    } finally {
      setCheckingInId(null);
    }
  }

  function handleDirectExpressCheckIn(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = lookupName.trim();
    const trimmedPhone = lookupPhone.trim();
    if (!trimmedName && !trimmedPhone) {
      toast.error("Enter a guest name or phone number to check in.");
      return;
    }

    void handleCheckIn({
      ...(trimmedName ? { fullName: trimmedName } : {}),
      ...(trimmedPhone ? { phone: trimmedPhone } : {}),
    });
  }

  function handleSwitchToWalkIn(prefillName: string, prefillPhone: string) {
    setFullName(prefillName);
    setPhone(prefillPhone);
    setEmail("");
    setOrganization("");
    setPreRegisteredPrompt(null);
    setWalkInSuccess(null);
    setExpressNotice(null);
    setMode("walkin");
  }

  // ============================================================================
  // LOCKED SCREEN
  // ============================================================================
  if (!unlocked) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-indigo-950 p-4 text-white">
        <div className="w-full max-w-md rounded-2xl border border-white/10 bg-slate-900/95 p-7">
          <div className="flex items-center justify-center gap-2.5 text-emerald-400">
            <Tablet className="h-6 w-6" />
            <span className="text-xs font-bold uppercase tracking-widest">
              Tablet Kiosk Mode
            </span>
          </div>

          <h1 className="mt-3 text-center text-2xl font-bold tracking-tight">
            {event.title}
          </h1>
          <p className="mt-1 text-center text-xs text-slate-400">
            {event.venue}
          </p>

          <form onSubmit={handleUnlock} className="mt-6 space-y-5">
            <div>
              <label className="block text-center text-xs font-medium text-slate-300">
                Enter Event Staff PIN (4–6 digits)
              </label>
              <div className="mt-2.5 flex h-14 items-center justify-center rounded-2xl border border-slate-700 bg-slate-950 px-4">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) =>
                    setPinInput(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                  }
                  placeholder="••••"
                  className="w-full bg-transparent text-center font-mono text-2xl tracking-[0.5em] text-white placeholder:text-slate-600 focus:outline-none"
                />
              </div>
            </div>

            {/* Touch Keypad */}
            <div className="grid grid-cols-3 gap-2.5">
              {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() =>
                    setPinInput((p) => (p.length < 6 ? p + digit : p))
                  }
                  className="h-14 rounded-2xl bg-slate-800 text-xl font-bold text-white transition active:scale-95 hover:bg-slate-700"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setPinInput("")}
                className="h-14 rounded-2xl bg-slate-800/70 text-xs font-semibold uppercase tracking-wider text-slate-300 hover:bg-slate-700"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() =>
                  setPinInput((p) => (p.length < 6 ? p + "0" : p))
                }
                className="h-14 rounded-2xl bg-slate-800 text-xl font-bold text-white transition active:scale-95 hover:bg-slate-700"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => setPinInput((p) => p.slice(0, -1))}
                aria-label="Backspace"
                className="flex h-14 items-center justify-center rounded-2xl bg-slate-800/70 text-slate-300 hover:bg-slate-700"
              >
                <Delete className="h-5 w-5" />
              </button>
            </div>

            <button
              type="submit"
              disabled={unlocking || pinInput.length < 4}
              className="inline-flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-base font-bold text-indigo-950 transition hover:bg-emerald-400 disabled:opacity-50"
            >
              {unlocking ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Lock className="h-5 w-5" />
              )}
              Unlock Attendance Kiosk
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ============================================================================
  // UNLOCKED TABLET KIOSK INTERFACE
  // ============================================================================
  const atCapacity = stats.registeredCount >= stats.capacity;

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      {/* Live Kiosk Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-indigo-950 px-4 py-3.5 text-white shadow-md sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
              <Tablet className="h-4 w-4" />
              <span>EventWithNexGenDS Kiosk</span>
              <span className="text-slate-500">&bull;</span>
              <span className="truncate text-slate-300">
                {formatEventDateRange(event.start_date, event.end_date)}
              </span>
            </div>
            <h1 className="truncate text-lg font-bold sm:text-xl">
              {event.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 rounded-2xl bg-white/10 px-4 py-2">
              <Users className="h-4 w-4 text-emerald-400" />
              <div className="text-right leading-tight">
                <span className="block text-sm font-bold text-white">
                  {stats.checkedInCount} Checked In
                </span>
                <span className="block text-[11px] text-slate-300">
                  {stats.registeredCount} / {stats.capacity} Registered
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setExitModalOpen(true)}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-3.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <LogOut className="h-4 w-4" />
              <span className="hidden sm:inline">Exit Kiosk</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Tablet Workspace */}
      <main className="mx-auto w-full max-w-5xl flex-1 p-4 sm:p-6">
        {/* Large Touch Mode Switcher */}
        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-white p-2 shadow-sm">
          <button
            type="button"
            onClick={() => setMode("walkin")}
            className={cn(
              "flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-bold transition sm:text-base",
              mode === "walkin"
                ? "bg-indigo-950 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50"
            )}
          >
            <UserPlus className="h-5 w-5" />
            Onsite Walk-In Registration
          </button>

          <button
            type="button"
            onClick={() => setMode("express")}
            className={cn(
              "flex min-h-[56px] items-center justify-center gap-2.5 rounded-xl px-4 text-sm font-bold transition sm:text-base",
              mode === "express"
                ? "bg-indigo-950 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-50"
            )}
          >
            <UserCheck className="h-5 w-5" />
            Express Check-In ({stats.registeredCount - stats.checkedInCount}{" "}
            pending)
          </button>
        </div>

        {/* WALK-IN REGISTRATION MODE */}
        {mode === "walkin" && (
          <div className="mt-6">
            {walkInSuccess ? (
              <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-emerald-400 bg-emerald-600 p-8 text-center text-white">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white text-emerald-600 shadow-lg">
                  <CheckCircle2 className="h-12 w-12" />
                </div>
                <h2 className="mt-6 text-3xl font-extrabold tracking-tight">
                  Welcome, {walkInSuccess.fullName}!
                </h2>
                <p className="mt-2 text-base text-emerald-100">
                  Checked in successfully &amp; Welcome SMS{" "}
                  {walkInSuccess.smsStatus === "mocked"
                    ? "logged (Mock mode)"
                    : walkInSuccess.smsStatus === "queued"
                      ? "queued for delivery"
                      : "dispatched"}
                  .
                </p>

                <div className="mt-6 inline-flex items-center gap-2.5 rounded-2xl bg-indigo-950 px-6 py-3 font-mono text-2xl font-bold tracking-widest text-white">
                  <Ticket className="h-6 w-6 text-emerald-400" />
                  {walkInSuccess.ticketCode}
                </div>

                <p className="mt-6 text-xs text-emerald-100">
                  Resetting screen automatically for the next guest...
                </p>
                <button
                  type="button"
                  onClick={() => setWalkInSuccess(null)}
                  className="mt-4 rounded-xl bg-white/20 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/30"
                >
                  Register Next Guest Now
                </button>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-indigo-950">
                      Fast Walk-In Registration &amp; Instant Check-In
                    </h2>
                    <p className="text-xs text-slate-500">
                      Guest is automatically checked in and sent a personalized
                      Welcome SMS.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                    <MessageSquareText className="h-3.5 w-3.5" />
                    Auto-Welcome SMS On
                  </div>
                </div>

                {atCapacity && (
                  <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                      <div>
                        <p className="text-sm font-bold text-amber-950">
                          Event Capacity Reached ({stats.registeredCount} /{" "}
                          {stats.capacity})
                        </p>
                        <p className="text-xs text-amber-800">
                          Enable staff override to admit additional VIP or
                          walk-in guests.
                        </p>
                      </div>
                    </div>
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-amber-950 shadow-xs">
                      <input
                        type="checkbox"
                        checked={overrideCapacity}
                        onChange={(e) => setOverrideCapacity(e.target.checked)}
                        className="h-4 w-4 rounded accent-amber-600"
                      />
                      Staff Override
                    </label>
                  </div>
                )}

                {preRegisteredPrompt && (
                  <div className="mt-5 flex flex-col gap-4 rounded-2xl border-2 border-indigo-300 bg-indigo-50 p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-indigo-700">
                        Already Pre-Registered
                      </p>
                      <p className="mt-1 text-lg font-bold text-indigo-950">
                        {preRegisteredPrompt.full_name} &bull;{" "}
                        <span className="font-mono">
                          {preRegisteredPrompt.ticket_code}
                        </span>
                      </p>
                      <p className="text-xs text-slate-600">
                        {formatPhoneDisplay(preRegisteredPrompt.phone)}
                        {preRegisteredPrompt.organization
                          ? ` • ${preRegisteredPrompt.organization}`
                          : ""}
                      </p>
                    </div>
                    {preRegisteredPrompt.checked_in ? (
                      <span className="inline-flex items-center gap-2 rounded-xl bg-emerald-100 px-4 py-3 text-sm font-bold text-emerald-800">
                        <CheckCircle2 className="h-5 w-5" />
                        Already Checked In
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={checkingInId === preRegisteredPrompt.id}
                        onClick={() =>
                          handleCheckIn({
                            participantId: preRegisteredPrompt.id,
                          })
                        }
                        className="inline-flex min-h-[52px] items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white shadow-sm hover:bg-emerald-500"
                      >
                        <UserCheck className="h-5 w-5" />
                        Tap to Check In Now
                      </button>
                    )}
                  </div>
                )}

                <form onSubmit={handleWalkInSubmit} className="mt-6 space-y-5">
                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Full Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter guest full name"
                        className="mt-2 h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Phone Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="024 123 4567"
                        className="mt-2 h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Organization / Department{" "}
                        <span className="text-slate-400">(optional)</span>
                      </label>
                      <input
                        type="text"
                        value={organization}
                        onChange={(e) => setOrganization(e.target.value)}
                        placeholder="Company, church, or department"
                        className="mt-2 h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-slate-700">
                        Email Address{" "}
                        <span className="text-slate-400">(optional)</span>
                      </label>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="guest@example.com"
                        className="mt-2 h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={submittingWalkIn}
                    className="inline-flex h-16 w-full items-center justify-center gap-3 rounded-2xl bg-emerald-600 px-6 text-lg font-bold text-white shadow-lg shadow-emerald-950/15 transition hover:bg-emerald-500 disabled:opacity-60"
                  >
                    {submittingWalkIn ? (
                      <>
                        <Loader2 className="h-6 w-6 animate-spin" />
                        Registering &amp; Sending Welcome SMS...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-6 w-6" />
                        Register &amp; Check In Guest
                      </>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* EXPRESS CHECK-IN MODE */}
        {mode === "express" && (
          <div className="mt-6 space-y-5">
            <form
              onSubmit={handleDirectExpressCheckIn}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row"
            >
              <div className="relative flex-1">
                <User className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={lookupName}
                  onChange={(e) => {
                    setLookupName(e.target.value);
                    setExpressNotice(null);
                  }}
                  placeholder="Guest Name (e.g. Kwame Boateng)"
                  className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 pr-10 pl-12 text-base text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
                {lookupName && (
                  <button
                    type="button"
                    aria-label="Clear name"
                    onClick={() => {
                      setLookupName("");
                      setExpressNotice(null);
                    }}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="relative flex-1">
                <Phone className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  value={lookupPhone}
                  onChange={(e) => {
                    setLookupPhone(e.target.value);
                    setExpressNotice(null);
                  }}
                  placeholder="Phone Number (e.g. 024 123 4567)"
                  className="h-14 w-full rounded-2xl border border-slate-200 bg-slate-50 pr-10 pl-12 text-base text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
                {lookupPhone && (
                  <button
                    type="button"
                    aria-label="Clear phone"
                    onClick={() => {
                      setLookupPhone("");
                      setExpressNotice(null);
                    }}
                    className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={
                  checkingInId === "direct-lookup" ||
                  (!lookupName.trim() && !lookupPhone.trim())
                }
                className="inline-flex h-14 shrink-0 items-center justify-center gap-2.5 rounded-2xl bg-indigo-950 px-6 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-900 disabled:opacity-50"
              >
                {checkingInId === "direct-lookup" ? (
                  <Loader2 className="h-5 w-5 animate-spin text-emerald-400" />
                ) : (
                  <UserCheck className="h-5 w-5 text-emerald-400" />
                )}
                Check In
              </button>
            </form>

            {expressNotice?.type === "multiple" && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-sm font-semibold text-amber-950">
                {expressNotice.message}
              </div>
            )}

            {expressNotice?.type === "not_found" && (
              <div className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-indigo-200 bg-indigo-50 p-5 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold text-indigo-950">
                    No pre-registered guest found
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {expressNotice.message} Register them as a walk-in with their
                    entered details pre-filled.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleSwitchToWalkIn(expressNotice.name, expressNotice.phone)
                  }
                  className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-500"
                >
                  <UserPlus className="h-4 w-4" />
                  Register &amp; Check In as Walk-In
                </button>
              </div>
            )}

            <div className="space-y-3">
              {loadingState && participants.length === 0 ? (
                <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-16 text-sm text-slate-500">
                  <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
                  Loading attendee list...
                </div>
              ) : participants.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
                  <p className="text-base font-semibold text-slate-800">
                    No matching participants found
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Check spelling or register this guest directly as a walk-in.
                  </p>
                  {(lookupName.trim() || lookupPhone.trim()) && (
                    <button
                      type="button"
                      onClick={() =>
                        handleSwitchToWalkIn(
                          lookupName.trim(),
                          lookupPhone.trim()
                        )
                      }
                      className="mt-4 inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-500"
                    >
                      <UserPlus className="h-4 w-4" />
                      Register &amp; Check In as Walk-In
                    </button>
                  )}
                </div>
              ) : (
                participants.map((p) => (
                  <div
                    key={p.id}
                    className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:p-5"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-indigo-950">
                          {p.full_name}
                        </h3>
                        <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700">
                          {p.ticket_code}
                        </span>
                        {p.checked_in && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Checked In
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                        <span>{formatPhoneDisplay(p.phone)}</span>
                        {p.organization && (
                          <span className="flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 text-slate-400" />
                            {p.organization}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="shrink-0">
                      {p.checked_in ? (
                        <div className="inline-flex h-12 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-5 text-sm font-semibold text-emerald-800">
                          <CheckCircle2 className="h-4 w-4" />
                          Verified
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={checkingInId === p.id}
                          onClick={() => handleCheckIn({ participantId: p.id })}
                          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-6 text-sm font-bold text-white shadow-xs transition hover:bg-emerald-500 disabled:opacity-60 sm:w-auto"
                        >
                          {checkingInId === p.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <UserCheck className="h-4 w-4" />
                          )}
                          Check In
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* PIN-Locked Exit Kiosk Modal */}
      {exitModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-indigo-950">
                Exit Kiosk Mode
              </h3>
              <button
                type="button"
                onClick={() => {
                  setExitModalOpen(false);
                  setExitPin("");
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Enter the staff Kiosk PIN to lock this tablet and return to Admin.
            </p>
            <form onSubmit={handleExitKiosk} className="mt-4 space-y-4">
              <input
                type="password"
                inputMode="numeric"
                maxLength={6}
                required
                autoFocus
                value={exitPin}
                onChange={(e) =>
                  setExitPin(e.target.value.replace(/[^0-9]/g, "").slice(0, 6))
                }
                placeholder="Enter Kiosk PIN"
                className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 text-center font-mono text-lg tracking-widest focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setExitModalOpen(false);
                    setExitPin("");
                  }}
                  className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={exiting || exitPin.length < 4}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-950 py-2.5 text-sm font-semibold text-white hover:bg-indigo-900 disabled:opacity-60"
                >
                  {exiting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Confirm Exit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
