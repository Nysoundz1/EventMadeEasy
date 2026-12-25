"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Megaphone,
  Send,
  Smartphone,
  Users,
} from "lucide-react";
import { toast } from "sonner";
import { normalizePhone } from "@/lib/phone";
import {
  calculateSmsSegments,
  renderSmsTemplate,
  type SmsBalanceInfo,
} from "@/lib/sms";
import { cn } from "@/lib/utils";

export interface BroadcastEventOption {
  id: string;
  title: string;
  status: "upcoming" | "live" | "completed";
  registeredCount: number;
  checkedInCount: number;
  notCheckedInCount: number;
}

export interface AllEventsUniqueCounts {
  all: number;
  checkedIn: number;
  notCheckedIn: number;
}

interface BroadcastSummary {
  totalRecipients: number;
  sentCount: number;
  mockedCount: number;
  failedCount: number;
  invalidNumbers: string[];
}

interface BroadcastResponse {
  summary: BroadcastSummary;
  results: Array<{
    recipient: string;
    status: string;
    provider: string;
    error: string | null;
  }>;
  error?: string;
}

const EVENT_PRESETS = [
  {
    label: "Event Reminder",
    body: "Hi {name}, reminder: {event_name} starts soon! Show ticket {ticket_code} at the gate for quick check-in. - EventsMadeEasy",
  },
  {
    label: "Gate Info",
    body: "Hi {name}, gates are open for {event_name}. Present ticket {ticket_code} or scan our entrance QR for fast check-in.",
  },
  {
    label: "Schedule Update",
    body: "Hi {name}, quick update for {event_name}: please arrive 20 mins early for seating. Ticket: {ticket_code}.",
  },
  {
    label: "Thank You",
    body: "Thank you {name} for joining us at {event_name}! We appreciate your presence.",
  },
];

const CUSTOM_PRESETS = [
  {
    label: "Quick Announcement",
    body: "Hello! Reminder that doors open at 5:00 PM today. Please arrive early with your team.",
  },
  {
    label: "Staff Briefing",
    body: "Team briefing starts 45 minutes before doors open at the main registration desk.",
  },
];

export function QuickBroadcastSmsCard({
  events,
  allEventsCounts,
  senderId,
  smsBalance,
}: {
  events: BroadcastEventOption[];
  allEventsCounts: AllEventsUniqueCounts;
  senderId: string;
  smsBalance: SmsBalanceInfo | null;
}) {
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);

  const defaultEventId = useMemo(() => {
    const active = events.find(
      (ev) => ev.status === "live" || ev.status === "upcoming"
    );
    return active?.id || events[0]?.id || "all";
  }, [events]);

  const [targetType, setTargetType] = useState<"event" | "custom">(
    events.length > 0 ? "event" : "custom"
  );
  const [selectedEventId, setSelectedEventId] = useState<string>(defaultEventId);
  const [audience, setAudience] = useState<
    "all" | "checked_in" | "not_checked_in"
  >("all");
  const [customNumbersRaw, setCustomNumbersRaw] = useState("");
  const [message, setMessage] = useState(
    events.length > 0 ? EVENT_PRESETS[0].body : CUSTOM_PRESETS[0].body
  );

  const [sendingBlast, setSendingBlast] = useState(false);
  const [lastResult, setLastResult] = useState<BroadcastResponse | null>(null);

  const [testPhone, setTestPhone] = useState("");
  const [sendingTest, setSendingTest] = useState(false);

  const selectedEvent = useMemo(
    () => events.find((ev) => ev.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  const eventCounts = useMemo(() => {
    if (selectedEventId === "all") {
      return {
        all: allEventsCounts.all,
        checked_in: allEventsCounts.checkedIn,
        not_checked_in: allEventsCounts.notCheckedIn,
      };
    }
    return {
      all: selectedEvent?.registeredCount ?? 0,
      checked_in: selectedEvent?.checkedInCount ?? 0,
      not_checked_in: selectedEvent?.notCheckedInCount ?? 0,
    };
  }, [selectedEventId, selectedEvent, allEventsCounts]);

  const parsedCustomNumbers = useMemo(() => {
    const tokens = customNumbersRaw
      .split(/[\n,;]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    const valid: string[] = [];
    const invalid: string[] = [];
    const seen = new Set<string>();

    for (const token of tokens) {
      const res = normalizePhone(token);
      if (!res.valid) {
        invalid.push(token);
        continue;
      }
      if (!seen.has(res.e164)) {
        seen.add(res.e164);
        valid.push(res.e164);
      }
    }

    return { valid, invalid, totalTokens: tokens.length };
  }, [customNumbersRaw]);

  const recipientCount =
    targetType === "event"
      ? eventCounts[audience]
      : parsedCustomNumbers.valid.length;

  const previewText = useMemo(() => {
    if (targetType === "custom") return message;
    return renderSmsTemplate(message, {
      name: "Kwame Mensah",
      event_name: selectedEvent?.title || events[0]?.title || "Your Event",
      ticket_code: "EME-8K4M2P",
    });
  }, [targetType, message, selectedEvent, events]);

  const segmentInfo = useMemo(
    () => calculateSmsSegments(previewText),
    [previewText]
  );

  const estimatedCredits = recipientCount * segmentInfo.segments;
  const hasShortfall =
    smsBalance !== null &&
    smsBalance.status !== "mock" &&
    smsBalance.smsCredits !== null &&
    estimatedCredits > smsBalance.smsCredits;

  function handleTargetSwitch(next: "event" | "custom") {
    setTargetType(next);
    setLastResult(null);
    if (next === "custom" && message.includes("{name}")) {
      setMessage(CUSTOM_PRESETS[0].body);
    } else if (next === "event" && message === CUSTOM_PRESETS[0].body) {
      setMessage(EVENT_PRESETS[0].body);
    }
  }

  function insertPlaceholder(token: string) {
    setMessage((prev) =>
      prev.endsWith(" ") || prev === "" ? `${prev}${token}` : `${prev} ${token}`
    );
  }

  async function handleSendTest(e: React.FormEvent) {
    e.preventDefault();
    if (!previewText.trim() || previewText.trim().length < 5) {
      toast.error("Enter a message of at least 5 characters first.");
      return;
    }

    setSendingTest(true);
    try {
      const res = await fetch("/api/sms/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId:
            targetType === "event" && selectedEventId !== "all"
              ? selectedEventId
              : undefined,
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
        `Test SMS ${data.result.status} via ${data.result.provider}.`
      );
      router.refresh();
    } catch {
      toast.error("Network error sending test SMS.");
    } finally {
      setSendingTest(false);
    }
  }

  async function handleSendBroadcast() {
    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 5) {
      toast.error("Message must be at least 5 characters.");
      return;
    }
    if (recipientCount === 0) {
      toast.error("No recipients match this audience.");
      return;
    }

    const audienceLabel =
      targetType === "custom"
        ? `${recipientCount} custom phone number(s)`
        : `${recipientCount} attendee(s) (${
            selectedEventId === "all" ? "All Events" : selectedEvent?.title
          })`;

    const confirmed = window.confirm(
      `Send broadcast SMS (${segmentInfo.segments} page${
        segmentInfo.segments > 1 ? "s" : ""
      } each, ~${estimatedCredits} credits) to ${audienceLabel}?`
    );
    if (!confirmed) return;

    setSendingBlast(true);
    setLastResult(null);

    try {
      const payload =
        targetType === "event"
          ? {
              targetType: "event" as const,
              eventId: selectedEventId,
              audience,
              message: trimmedMessage,
            }
          : {
              targetType: "custom" as const,
              recipients: parsedCustomNumbers.valid,
              message: trimmedMessage,
            };

      const res = await fetch("/api/sms/broadcast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as BroadcastResponse;
      if (!res.ok) {
        toast.error(data.error || "Broadcast SMS failed.");
        return;
      }

      setLastResult(data);
      const delivered = data.summary.sentCount + data.summary.mockedCount;
      toast.success(
        `Broadcast sent: ${delivered} delivered, ${data.summary.failedCount} failed.`
      );
      router.refresh();
    } catch {
      toast.error("Network error sending broadcast SMS.");
    } finally {
      setSendingBlast(false);
    }
  }

  const presets = targetType === "event" ? EVENT_PRESETS : CUSTOM_PRESETS;
  const failedItems =
    lastResult?.results.filter((r) => r.status === "failed") || [];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-950 text-white">
            <Megaphone className="h-4 w-4 text-emerald-400" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-indigo-950">
                Quick Broadcast SMS
              </h2>
              <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                Sender: {senderId}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Send an immediate SMS blast to event attendees or a pasted phone
              list.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
        >
          {collapsed ? (
            <>
              Expand
              <ChevronDown className="h-3.5 w-3.5" />
            </>
          ) : (
            <>
              Collapse
              <ChevronUp className="h-3.5 w-3.5" />
            </>
          )}
        </button>
      </div>

      {!collapsed && (
        <div className="grid gap-6 p-6 lg:grid-cols-12">
          {/* Left: Audience & Composer */}
          <div className="space-y-4 lg:col-span-7">
            {/* Target Mode Tabs */}
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => handleTargetSwitch("event")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition",
                  targetType === "event"
                    ? "bg-white text-indigo-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <Users className="h-3.5 w-3.5" />
                Event Attendees
              </button>
              <button
                type="button"
                onClick={() => handleTargetSwitch("custom")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition",
                  targetType === "custom"
                    ? "bg-white text-indigo-950 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                <Smartphone className="h-3.5 w-3.5" />
                Custom Numbers
              </button>
            </div>

            {targetType === "event" ? (
              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div>
                  <label
                    htmlFor="broadcast-event"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    Target Event
                  </label>
                  <select
                    id="broadcast-event"
                    value={selectedEventId}
                    onChange={(e) => setSelectedEventId(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:outline-none"
                  >
                    {events.map((ev) => (
                      <option key={ev.id} value={ev.id}>
                        {ev.title} ({ev.registeredCount} registered)
                      </option>
                    ))}
                    <option value="all">
                      All Events ({allEventsCounts.all} unique contacts)
                    </option>
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-semibold text-slate-700">
                    Audience Filter
                  </span>
                  <div className="mt-1.5 grid gap-2 sm:grid-cols-3">
                    {(
                      [
                        {
                          key: "all",
                          label: "All Registered",
                          count: eventCounts.all,
                        },
                        {
                          key: "checked_in",
                          label: "Checked In",
                          count: eventCounts.checked_in,
                        },
                        {
                          key: "not_checked_in",
                          label: "Not Checked In",
                          count: eventCounts.not_checked_in,
                        },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setAudience(opt.key)}
                        className={cn(
                          "rounded-xl border px-3 py-2 text-left transition",
                          audience === opt.key
                            ? "border-indigo-600 bg-white text-indigo-950 ring-1 ring-indigo-600"
                            : "border-slate-200 bg-white/80 text-slate-600 hover:bg-white"
                        )}
                      >
                        <p className="text-[11px] font-semibold">{opt.label}</p>
                        <p className="mt-0.5 text-sm font-bold text-indigo-950">
                          {opt.count}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="broadcast-custom-phones"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Phone Numbers (comma, semicolon, or new line separated)
                  </label>
                  <span className="text-xs font-semibold text-emerald-700">
                    {parsedCustomNumbers.valid.length} valid
                  </span>
                </div>
                <textarea
                  id="broadcast-custom-phones"
                  rows={3}
                  value={customNumbersRaw}
                  onChange={(e) => setCustomNumbersRaw(e.target.value)}
                  placeholder={"024 123 4567\n055 987 6543, +233201112233"}
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:outline-none"
                />
                {parsedCustomNumbers.invalid.length > 0 && (
                  <p className="text-[11px] font-medium text-amber-800">
                    Invalid format skipped ({parsedCustomNumbers.invalid.length}
                    ): {parsedCustomNumbers.invalid.slice(0, 4).join(", ")}
                    {parsedCustomNumbers.invalid.length > 4 ? "..." : ""}
                  </p>
                )}
              </div>
            )}

            {/* Quick Presets + Personalization */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-700">
                  Quick Templates
                </span>
                {targetType === "event" && (
                  <div className="flex flex-wrap gap-1.5">
                    {["{name}", "{event_name}", "{ticket_code}"].map(
                      (token) => (
                        <button
                          key={token}
                          type="button"
                          onClick={() => insertPlaceholder(token)}
                          className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          + {token}
                        </button>
                      )
                    )}
                  </div>
                )}
              </div>

              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {presets.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setMessage(preset.body)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Composer Textarea */}
            <div>
              <textarea
                rows={4}
                maxLength={480}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Type your SMS broadcast message..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span>
                  <strong>{segmentInfo.length}</strong> chars ({segmentInfo.encoding})
                  &bull; <strong>{segmentInfo.segments}</strong> SMS page(s)
                </span>
                <span>
                  Est. usage: <strong>{estimatedCredits}</strong> credit(s)
                  {smsBalance?.smsCredits !== null &&
                  smsBalance?.smsCredits !== undefined &&
                  smsBalance.status !== "mock"
                    ? ` / ${smsBalance.smsCredits} available`
                    : ""}
                </span>
              </div>
            </div>

            {hasShortfall && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Estimated broadcast needs {estimatedCredits} credits, but only{" "}
                  {smsBalance?.smsCredits} credits remain. Top up Arkesel or
                  shorten the message to 1 SMS page.
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={
                sendingBlast ||
                recipientCount === 0 ||
                message.trim().length < 5
              }
              onClick={handleSendBroadcast}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-950 px-5 py-3 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-900 disabled:opacity-50"
            >
              {sendingBlast ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Sending Broadcast ({recipientCount} Recipients)...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 text-emerald-400" />
                  Send Quick Blast ({recipientCount} Recipient
                  {recipientCount === 1 ? "" : "s"})
                </>
              )}
            </button>
          </div>

          {/* Right: Handset Preview, Test SMS & Delivery Summary */}
          <div className="space-y-4 lg:col-span-5">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Message Preview
              </p>
              <div className="mt-3 rounded-2xl bg-slate-900 p-4 text-white">
                <div className="mb-2.5 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Sender: {senderId}</span>
                  <span>
                    {segmentInfo.segments} page
                    {segmentInfo.segments > 1 ? "s" : ""}
                  </span>
                </div>
                <div className="rounded-xl rounded-tl-xs bg-emerald-600 p-3.5 text-xs leading-relaxed text-white sm:text-sm">
                  {previewText || "Type a message to preview..."}
                </div>
              </div>

              <form
                onSubmit={handleSendTest}
                className="mt-4 space-y-2 border-t border-slate-200 pt-4"
              >
                <label className="block text-xs font-bold text-indigo-950">
                  Send Quick Test SMS First
                </label>
                <div className="flex gap-2">
                  <input
                    type="tel"
                    required
                    value={testPhone}
                    onChange={(e) => setTestPhone(e.target.value)}
                    placeholder="024 123 4567"
                    className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={sendingTest || previewText.trim().length < 5}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
                  >
                    {sendingTest && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Test
                  </button>
                </div>
              </form>
            </div>

            {lastResult && (
              <div className="rounded-xl border border-emerald-200 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                  <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  Latest Broadcast Result
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-lg bg-emerald-50 p-2">
                    <p className="text-emerald-700">Sent</p>
                    <p className="text-base font-bold text-emerald-800">
                      {lastResult.summary.sentCount}
                    </p>
                  </div>
                  <div className="rounded-lg bg-indigo-50 p-2">
                    <p className="text-indigo-700">Mocked</p>
                    <p className="text-base font-bold text-indigo-800">
                      {lastResult.summary.mockedCount}
                    </p>
                  </div>
                  <div className="rounded-lg bg-rose-50 p-2">
                    <p className="text-rose-700">Failed</p>
                    <p className="text-base font-bold text-rose-800">
                      {lastResult.summary.failedCount}
                    </p>
                  </div>
                </div>
                {failedItems.length > 0 && (
                  <div className="mt-3 space-y-1 rounded-lg bg-rose-50 p-2.5 text-[11px] text-rose-800">
                    <p className="font-semibold">
                      Failed deliveries ({failedItems.length}):
                    </p>
                    {failedItems.slice(0, 3).map((item, idx) => (
                      <p key={idx} className="truncate">
                        {item.recipient}: {item.error || "Dispatch failed"}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
