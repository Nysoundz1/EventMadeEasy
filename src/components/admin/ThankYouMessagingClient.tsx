"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  MessageSquareHeart,
  Send,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { SmsBalanceCard } from "@/components/admin/SmsBalanceCard";
import { formatPhoneDisplay } from "@/lib/phone";
import {
  calculateSmsSegments,
  renderSmsTemplate,
  type SmsBalanceInfo,
} from "@/lib/sms";
import type { EventRecord, Participant, SmsLog } from "@/types/database";

interface BlastResult {
  summary: {
    totalEligible: number;
    sentCount: number;
    mockedCount: number;
    failedCount: number;
  };
  results: Array<{
    participantId: string;
    fullName: string;
    phone: string;
    status: string;
    provider: string;
    error: string | null;
  }>;
}

export function ThankYouMessagingClient({
  event,
  initialParticipants,
  initialLogs,
  initialSmsBalance = null,
}: {
  event: EventRecord;
  initialParticipants: Participant[];
  initialLogs: SmsLog[];
  initialSmsBalance?: SmsBalanceInfo | null;
}) {
  const [participants, setParticipants] =
    useState<Participant[]>(initialParticipants);
  const [logs, setLogs] = useState<SmsLog[]>(initialLogs);
  const [smsBalance, setSmsBalance] = useState<SmsBalanceInfo | null>(
    initialSmsBalance
  );
  const [template, setTemplate] = useState(event.thank_you_sms_template);
  const [audience, setAudience] = useState<"checked_in" | "all">("checked_in");
  const [sendingBlast, setSendingBlast] = useState(false);
  const [blastResult, setBlastResult] = useState<BlastResult | null>(null);

  // Test SMS
  const [testPhone, setTestPhone] = useState("");
  const [sendingTest, setSendingTest] = useState(false);

  const audienceStats = useMemo(() => {
    const pool =
      audience === "checked_in"
        ? participants.filter((p) => p.checked_in)
        : participants;
    const alreadySent = pool.filter((p) => p.thank_you_sms_sent);
    const eligible = pool.filter((p) => !p.thank_you_sms_sent);

    return {
      totalInAudience: pool.length,
      alreadySentCount: alreadySent.length,
      eligibleCount: eligible.length,
      sampleName: eligible[0]?.full_name || pool[0]?.full_name || "Attendee Name",
      sampleTicket: eligible[0]?.ticket_code || pool[0]?.ticket_code || "EME-000000",
    };
  }, [participants, audience]);

  const previewText = useMemo(
    () =>
      renderSmsTemplate(template, {
        name: audienceStats.sampleName,
        event_name: event.title,
        ticket_code: audienceStats.sampleTicket,
      }),
    [template, audienceStats.sampleName, audienceStats.sampleTicket, event.title]
  );

  const segmentInfo = useMemo(
    () => calculateSmsSegments(previewText),
    [previewText]
  );

  async function refreshBalanceSilently() {
    if (!initialSmsBalance) return;
    try {
      const res = await fetch("/api/sms/balance", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { balance?: SmsBalanceInfo };
      if (data.balance) setSmsBalance(data.balance);
    } catch {
      // Ignore silent refresh network errors
    }
  }

  function insertPlaceholder(token: string) {
    setTemplate((prev) => (prev.endsWith(" ") || prev === "" ? `${prev}${token}` : `${prev} ${token}`));
  }

  async function handleSendTest(e: React.FormEvent) {
    e.preventDefault();
    setSendingTest(true);
    try {
      const res = await fetch("/api/sms/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          phone: testPhone,
          message: previewText,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Test SMS failed.");
        return;
      }
      toast.success(
        `Test SMS ${data.result.status} via ${data.result.provider}!`
      );
      setLogs((prev) => [
        {
          id: `temp-${Date.now()}`,
          event_id: event.id,
          participant_id: null,
          recipient_phone: testPhone,
          message_type: "custom",
          message_body: previewText,
          provider: data.result.provider,
          status: data.result.status,
          provider_response: data.result.response,
          sent_at: new Date().toISOString(),
        },
        ...prev,
      ]);
      void refreshBalanceSilently();
    } catch {
      toast.error("Network error sending test SMS.");
    } finally {
      setSendingTest(false);
    }
  }

  async function handleSendBlast() {
    if (audienceStats.eligibleCount === 0) {
      toast.info("No eligible recipients remaining in this audience.");
      return;
    }

    const confirmed = window.confirm(
      `Dispatch Thank You SMS to ${audienceStats.eligibleCount} eligible attendee(s)? Guests who already received a Thank You message are automatically skipped.`
    );
    if (!confirmed) return;

    setSendingBlast(true);
    setBlastResult(null);

    try {
      const res = await fetch("/api/sms/thank-you-blast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: event.id,
          template,
          audience,
        }),
      });

      const data = (await res.json()) as BlastResult & { error?: string };
      if (!res.ok) {
        toast.error(data.error || "Thank You blast failed.");
        return;
      }

      setBlastResult(data);

      // Update local state for succeeded recipients
      const succeededIds = new Set(
        data.results
          .filter((r) => r.status === "sent" || r.status === "mocked")
          .map((r) => r.participantId)
      );

      setParticipants((prev) =>
        prev.map((p) =>
          succeededIds.has(p.id) ? { ...p, thank_you_sms_sent: true } : p
        )
      );

      // Prepend new logs locally
      const nowIso = new Date().toISOString();
      const newLogs: SmsLog[] = data.results.map((r, i) => ({
        id: `blast-${Date.now()}-${i}`,
        event_id: event.id,
        participant_id: r.participantId,
        recipient_phone: r.phone,
        message_type: "thank_you",
        message_body: renderSmsTemplate(template, {
          name: r.fullName,
          event_name: event.title,
        }),
        provider: r.provider,
        status: r.status as SmsLog["status"],
        provider_response: null,
        sent_at: nowIso,
      }));
      setLogs((prev) => [...newLogs, ...prev]);

      toast.success(
        `Blast complete: ${data.summary.sentCount + data.summary.mockedCount} delivered, ${data.summary.failedCount} failed.`
      );
      void refreshBalanceSilently();
    } catch {
      toast.error("Network error dispatching Thank You blast.");
    } finally {
      setSendingBlast(false);
    }
  }

  return (
    <div className="space-y-6">
      {smsBalance && (
        <SmsBalanceCard
          initialBalance={smsBalance}
          controlledBalance={smsBalance}
          onBalanceUpdate={setSmsBalance}
          variant="banner"
          requiredCredits={audienceStats.eligibleCount * segmentInfo.segments}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Composer Card */}
        <div className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-7">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <MessageSquareHeart className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-indigo-950">
                  Post-Event Thank You SMS Composer
                </h2>
                <p className="text-xs text-slate-500">
                  Automatically skips guests who already received a Thank You
                  SMS.
                </p>
              </div>
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-semibold text-slate-700">
                Message Template
              </label>
              <div className="flex gap-1.5">
                {["{name}", "{event_name}", "{ticket_code}"].map((token) => (
                  <button
                    key={token}
                    type="button"
                    onClick={() => insertPlaceholder(token)}
                    className="rounded-lg bg-indigo-50 px-2.5 py-1 font-mono text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    + {token}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={4}
              value={template}
              onChange={(e) => setTemplate(e.target.value)}
              className="mt-2 w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />

            <div className="mt-2 flex flex-wrap items-center justify-between text-xs text-slate-500">
              <span>
                Preview length: <strong>{segmentInfo.length} chars</strong> (
                {segmentInfo.encoding})
              </span>
              <span>
                <strong>{segmentInfo.segments} SMS page(s)</strong> &bull;{" "}
                {segmentInfo.remainingInSegment} chars left in current page
              </span>
            </div>
          </div>

          {/* Audience Selector */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Target Audience
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setAudience("checked_in")}
                className={`rounded-2xl border p-4 text-left transition ${
                  audience === "checked_in"
                    ? "border-indigo-600 bg-indigo-50/70"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <p className="text-xs font-bold text-indigo-950">
                  Checked-In Attendees Only
                </p>
                <p className="mt-0.5 text-[11px] text-emerald-700">
                  Recommended for post-event appreciation
                </p>
              </button>

              <button
                type="button"
                onClick={() => setAudience("all")}
                className={`rounded-2xl border p-4 text-left transition ${
                  audience === "all"
                    ? "border-indigo-600 bg-indigo-50/70"
                    : "border-slate-200 bg-white hover:bg-slate-50"
                }`}
              >
                <p className="text-xs font-bold text-indigo-950">
                  All Registered Participants
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Includes pre-registered no-shows
                </p>
              </button>
            </div>
          </div>

          {/* Eligibility Summary */}
          <div className="grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
            <div>
              <p className="text-[11px] text-slate-500">In Audience</p>
              <p className="text-xl font-bold text-indigo-950">
                {audienceStats.totalInAudience}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">Already Sent</p>
              <p className="text-xl font-bold text-slate-500">
                {audienceStats.alreadySentCount}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-emerald-700">Eligible Now</p>
              <p className="text-xl font-bold text-emerald-700">
                {audienceStats.eligibleCount}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={sendingBlast || audienceStats.eligibleCount === 0}
            onClick={handleSendBlast}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-950 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-900 disabled:opacity-50"
          >
            {sendingBlast ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Dispatching Batch Thank You SMS...
              </>
            ) : (
              <>
                <Send className="h-4 w-4 text-emerald-400" />
                Send Thank You Blast ({audienceStats.eligibleCount} Recipients)
              </>
            )}
          </button>
        </div>

        {/* Live Preview & Test SMS */}
        <div className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
              <Smartphone className="h-4 w-4 text-indigo-600" />
              Live Handset Preview
            </div>

            <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-900 p-5 text-white">
              <div className="mb-3 flex items-center justify-between text-[11px] text-slate-400">
                <span>Sender: EventEasy</span>
                <span>Sample: {audienceStats.sampleName}</span>
              </div>
              <div className="rounded-2xl rounded-tl-xs bg-emerald-600 p-4 text-sm leading-relaxed text-white shadow-sm">
                {previewText}
              </div>
            </div>

            <form onSubmit={handleSendTest} className="mt-5 space-y-3 border-t border-slate-100 pt-5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                Send Single Test SMS Before Blasting
              </label>
              <div className="flex gap-2">
                <input
                  type="tel"
                  required
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  placeholder="024 123 4567"
                  className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sendingTest}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  {sendingTest && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Test SMS
                </button>
              </div>
            </form>
          </div>

          {blastResult && (
            <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-xs">
              <h3 className="text-sm font-bold text-indigo-950">
                Latest Blast Delivery Summary
              </h3>
              <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl bg-emerald-50 p-2.5">
                  <p className="text-emerald-700">Sent</p>
                  <p className="text-lg font-bold text-emerald-800">
                    {blastResult.summary.sentCount}
                  </p>
                </div>
                <div className="rounded-xl bg-indigo-50 p-2.5">
                  <p className="text-indigo-700">Mocked</p>
                  <p className="text-lg font-bold text-indigo-800">
                    {blastResult.summary.mockedCount}
                  </p>
                </div>
                <div className="rounded-xl bg-rose-50 p-2.5">
                  <p className="text-rose-700">Failed</p>
                  <p className="text-lg font-bold text-rose-800">
                    {blastResult.summary.failedCount}
                  </p>
                </div>
              </div>
              {blastResult.summary.failedCount > 0 && (
                <p className="mt-3 flex items-center gap-1.5 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  Failed recipients remain unmarked so you can retry safely.
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* SMS Logs History Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="border-b border-slate-100 px-6 py-4">
          <h3 className="text-base font-bold text-indigo-950">
            Event SMS Delivery Log ({logs.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-3">Recipient</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Message</th>
                <th className="px-5 py-3">Provider</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Sent At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-slate-500"
                  >
                    No SMS logs recorded for this event yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/60">
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {formatPhoneDisplay(log.recipient_phone)}
                    </td>
                    <td className="px-5 py-3 capitalize text-slate-600">
                      {log.message_type.replace("_", " ")}
                    </td>
                    <td className="max-w-sm truncate px-5 py-3 text-slate-600">
                      {log.message_body}
                    </td>
                    <td className="px-5 py-3 uppercase text-slate-500">
                      {log.provider}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold capitalize ${
                          log.status === "sent"
                            ? "bg-emerald-50 text-emerald-700"
                            : log.status === "mocked"
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-rose-50 text-rose-700"
                        }`}
                      >
                        {log.status !== "failed" && (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {log.status}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {new Date(log.sent_at).toLocaleString("en-GH")}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
