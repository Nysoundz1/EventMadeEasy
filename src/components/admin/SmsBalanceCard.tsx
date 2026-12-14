"use client";

import { useState } from "react";
import { AlertTriangle, RefreshCw, Wallet } from "lucide-react";
import { toast } from "sonner";
import type { SmsBalanceInfo } from "@/lib/sms";

function getBalanceTone(balance: SmsBalanceInfo) {
  if (balance.status === "mock") {
    return {
      text: "text-slate-700",
      badgeClass: "bg-slate-100 text-slate-700",
      badgeText: "Mock mode (no credits used)",
    };
  }
  if (balance.status === "error" || balance.smsCredits === null) {
    return {
      text: "text-rose-700",
      badgeClass: "bg-rose-50 text-rose-700",
      badgeText: "Unavailable",
    };
  }
  if (balance.smsCredits <= 25) {
    return {
      text: "text-rose-700",
      badgeClass: "bg-rose-50 text-rose-700",
      badgeText: "Critical low balance",
    };
  }
  if (balance.smsCredits <= 100) {
    return {
      text: "text-amber-700",
      badgeClass: "bg-amber-50 text-amber-800",
      badgeText: "Low credits — top up soon",
    };
  }
  return {
    text: "text-emerald-700",
    badgeClass: "bg-emerald-50 text-emerald-700",
    badgeText: balance.status === "cached" ? "Last logged balance" : "Active",
  };
}

export function SmsBalanceCard({
  initialBalance,
  controlledBalance,
  onBalanceUpdate,
  variant = "kpi",
  requiredCredits,
}: {
  initialBalance: SmsBalanceInfo;
  controlledBalance?: SmsBalanceInfo;
  onBalanceUpdate?: (next: SmsBalanceInfo) => void;
  variant?: "kpi" | "banner";
  requiredCredits?: number;
}) {
  const [internalBalance, setInternalBalance] =
    useState<SmsBalanceInfo>(initialBalance);
  const [refreshing, setRefreshing] = useState(false);

  const balance = controlledBalance ?? internalBalance;
  const tone = getBalanceTone(balance);

  const hasShortfall =
    typeof requiredCredits === "number" &&
    requiredCredits > 0 &&
    balance.status !== "mock" &&
    balance.smsCredits !== null &&
    requiredCredits > balance.smsCredits;

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/sms/balance", { cache: "no-store" });
      const data = (await res.json()) as {
        balance?: SmsBalanceInfo;
        error?: string;
      };
      if (!res.ok || !data.balance) {
        toast.error(data.error || "Could not refresh SMS balance.");
        return;
      }
      setInternalBalance(data.balance);
      onBalanceUpdate?.(data.balance);
      if (data.balance.status === "ok") {
        toast.success("SMS balance refreshed.");
      } else if (data.balance.status === "cached") {
        toast.info("Showing last logged SMS balance (live lookup unavailable).");
      }
    } catch {
      toast.error("Network error refreshing SMS balance.");
    } finally {
      setRefreshing(false);
    }
  }

  if (variant === "banner") {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <Wallet className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  SMS Balance Remaining
                </p>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tone.badgeClass}`}
                >
                  {tone.badgeText}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                {balance.status === "mock" ? (
                  <p className="text-lg font-bold text-indigo-950">Mock Mode</p>
                ) : balance.smsCredits !== null ? (
                  <p className={`text-xl font-bold ${tone.text}`}>
                    {balance.smsCredits.toLocaleString()} SMS credits
                  </p>
                ) : (
                  <p className="text-sm font-semibold text-rose-700">
                    {balance.error || "Balance unavailable"}
                  </p>
                )}
                {balance.mainBalance && (
                  <p className="text-xs font-medium text-slate-500">
                    Main wallet:{" "}
                    <span className="font-semibold text-slate-800">
                      {balance.mainBalance}
                    </span>
                  </p>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            {refreshing ? "Checking..." : "Refresh Balance"}
          </button>
        </div>

        {hasShortfall && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-900">
            <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
            <span>
              This blast needs an estimated{" "}
              <strong>{requiredCredits?.toLocaleString()} credits</strong>, which
              exceeds your{" "}
              <strong>{balance.smsCredits?.toLocaleString()} remaining</strong>{" "}
              SMS credits. Top up your Arkesel account before dispatching.
            </span>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-slate-500">
          SMS Balance Left
        </span>
        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          title="Refresh live SMS balance"
          aria-label="Refresh live SMS balance"
          className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition hover:bg-slate-100 disabled:opacity-60"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
          />
        </button>
      </div>

      {balance.status === "mock" ? (
        <p className="mt-2 text-2xl font-bold text-slate-700">Mock</p>
      ) : balance.smsCredits !== null ? (
        <p className={`mt-2 text-3xl font-bold ${tone.text}`}>
          {balance.smsCredits.toLocaleString()}
        </p>
      ) : (
        <p className="mt-2 text-lg font-bold text-rose-700">Unavailable</p>
      )}

      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
        <p className="text-xs text-slate-500">
          {balance.status === "mock"
            ? "Sandbox mode active"
            : balance.mainBalance
              ? `Wallet: ${balance.mainBalance}`
              : balance.error || "Arkesel SMS credits"}
        </p>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${tone.badgeClass}`}
        >
          {tone.badgeText}
        </span>
      </div>
    </div>
  );
}
