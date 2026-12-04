"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  MessageSquareCheck,
  Search,
  Trash2,
  Upload,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { formatPhoneDisplay } from "@/lib/phone";
import { formatTimeOnly } from "@/lib/utils";
import type { Participant, UserRole } from "@/types/database";

interface CsvImportResult {
  summary: {
    totalRows: number;
    importedCount: number;
    skippedDuplicatesCount: number;
    invalidRowsCount: number;
    smsSentCount: number;
  };
  skippedDuplicates: Array<{
    rowNumber: number;
    name: string;
    phone: string;
    reason: string;
  }>;
  invalidRows: Array<{
    rowNumber: number;
    name: string;
    phone: string;
    reason: string;
  }>;
}

export function ParticipantsManagerClient({
  eventId,
  initialParticipants,
  role,
}: {
  eventId: string;
  initialParticipants: Participant[];
  role: UserRole;
}) {
  const isStaffOrAdmin = role === "admin" || role === "staff";

  const [participants, setParticipants] =
    useState<Participant[]>(initialParticipants);
  const [search, setSearch] = useState("");
  const [checkFilter, setCheckFilter] = useState<"all" | "checked_in" | "pending">(
    "all"
  );
  const [sourceFilter, setSourceFilter] = useState<
    "all" | "online" | "onsite_kiosk" | "admin_import"
  >("all");
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Add Participant Modal
  const [addOpen, setAddOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newOrg, setNewOrg] = useState("");
  const [newCheckedIn, setNewCheckedIn] = useState(false);
  const [newSendSms, setNewSendSms] = useState(true);
  const [adding, setAdding] = useState(false);

  // Bulk CSV Import Modal
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [importSendSms, setImportSendSms] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState<CsvImportResult | null>(
    null
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return participants.filter((p) => {
      if (checkFilter === "checked_in" && !p.checked_in) return false;
      if (checkFilter === "pending" && p.checked_in) return false;
      if (sourceFilter !== "all" && p.registration_source !== sourceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.ticket_code.toLowerCase().includes(q) ||
        (p.email || "").toLowerCase().includes(q) ||
        (p.organization || "").toLowerCase().includes(q)
      );
    });
  }, [participants, search, checkFilter, sourceFilter]);

  async function handleToggleCheckIn(participant: Participant) {
    setTogglingId(participant.id);
    try {
      const res = await fetch(
        `/api/admin/events/${eventId}/participants/${participant.id}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            checkedIn: !participant.checked_in,
            sendWelcomeSms: true,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update check-in status.");
        return;
      }

      setParticipants((prev) =>
        prev.map((p) => (p.id === participant.id ? data.participant : p))
      );
      toast.success(
        data.participant.checked_in
          ? `${participant.full_name} checked in${
              data.smsResult ? ` (Welcome SMS ${data.smsResult.status})` : ""
            }.`
          : `${participant.full_name} marked as pending.`
      );
    } catch {
      toast.error("Network error updating participant.");
    } finally {
      setTogglingId(null);
    }
  }

  async function handleDelete(participant: Participant) {
    if (!window.confirm(`Remove ${participant.full_name} from this event?`)) {
      return;
    }

    setDeletingId(participant.id);
    try {
      const res = await fetch(
        `/api/admin/events/${eventId}/participants/${participant.id}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json();
        toast.error(data.error || "Failed to delete participant.");
        return;
      }
      setParticipants((prev) => prev.filter((p) => p.id !== participant.id));
      toast.success("Participant removed.");
    } catch {
      toast.error("Network error removing participant.");
    } finally {
      setDeletingId(null);
    }
  }

  async function handleAddParticipant(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    try {
      const res = await fetch(`/api/admin/events/${eventId}/participants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: newName,
          phone: newPhone,
          email: newEmail,
          organization: newOrg,
          checkedIn: newCheckedIn,
          sendConfirmationSms: newSendSms,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not add participant.");
        return;
      }

      setParticipants((prev) => [data.participant, ...prev]);
      setAddOpen(false);
      setNewName("");
      setNewPhone("");
      setNewEmail("");
      setNewOrg("");
      setNewCheckedIn(false);
      toast.success("Participant added to database!");
    } catch {
      toast.error("Network error adding participant.");
    } finally {
      setAdding(false);
    }
  }

  async function handleCsvFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
  }

  function downloadSampleCsv() {
    const sample = [
      "full_name,phone,email,organization",
      "Kofi Annan,0244112233,kofi@example.com,Accra Tech Hub",
      "Abena Boateng,+233208998877,abena@example.com,Fidelity Bank",
    ].join("\n");
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "eventmadeeasy-sample-import.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleBulkImport(e: React.FormEvent) {
    e.preventDefault();
    setImporting(true);
    setImportResult(null);

    try {
      const res = await fetch(
        `/api/admin/events/${eventId}/participants/import`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            csvText,
            sendRegistrationSms: importSendSms,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "CSV import failed.");
        return;
      }

      setImportResult(data);
      toast.success(
        `Imported ${data.summary.importedCount} participants (${data.summary.skippedDuplicatesCount} skipped).`
      );
      // Refresh page data cleanly
      window.location.reload();
    } catch {
      toast.error("Network error during CSV import.");
    } finally {
      setImporting(false);
    }
  }

  const checkedInCount = participants.filter((p) => p.checked_in).length;

  return (
    <div className="space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700">
            Total: <span className="text-indigo-950">{participants.length}</span>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-semibold text-emerald-800">
            Checked In: {checkedInCount}
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-800">
            Pending: {participants.length - checkedInCount}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/admin/events/${eventId}/participants/export`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
          >
            <Download className="h-4 w-4 text-indigo-600" />
            Export Database to CSV
          </a>

          {isStaffOrAdmin && (
            <>
              <button
                type="button"
                onClick={() => {
                  setImportResult(null);
                  setImportOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
              >
                <Upload className="h-4 w-4 text-emerald-600" />
                Bulk CSV Import
              </button>

              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-900"
              >
                <UserPlus className="h-4 w-4" />
                Add Participant
              </button>
            </>
          )}
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ["all", "All"],
              ["checked_in", "Checked In"],
              ["pending", "Not Checked In"],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setCheckFilter(val)}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                checkFilter === val
                  ? "bg-indigo-950 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {label}
            </button>
          ))}

          <span className="mx-1 text-slate-300">|</span>

          <select
            value={sourceFilter}
            onChange={(e) =>
              setSourceFilter(
                e.target.value as
                  | "all"
                  | "online"
                  | "onsite_kiosk"
                  | "admin_import"
              )
            }
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none"
          >
            <option value="all">All Sources</option>
            <option value="online">Online Pre-Reg</option>
            <option value="onsite_kiosk">Onsite Kiosk</option>
            <option value="admin_import">Admin Import</option>
          </select>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, phone, org, or ticket..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-3.5">Attendee</th>
                <th className="px-5 py-3.5">Contact</th>
                <th className="px-5 py-3.5">Ticket &amp; Source</th>
                <th className="px-5 py-3.5">Check-In</th>
                <th className="px-5 py-3.5">SMS Status</th>
                {isStaffOrAdmin && <th className="px-5 py-3.5 text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={isStaffOrAdmin ? 6 : 5}
                    className="px-6 py-12 text-center text-sm text-slate-500"
                  >
                    No participants match the selected filters.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-indigo-950">
                        {p.full_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {p.organization || "Individual"}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <p className="font-medium text-slate-800">
                        {formatPhoneDisplay(p.phone)}
                      </p>
                      {p.email && <p className="text-slate-500">{p.email}</p>}
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      <span className="inline-block rounded-lg bg-slate-100 px-2 py-0.5 font-mono font-bold text-indigo-950">
                        {p.ticket_code}
                      </span>
                      <p className="mt-1 capitalize text-slate-500">
                        {p.registration_source.replace("_", " ")}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 text-xs">
                      {p.checked_in ? (
                        <div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Checked In
                          </span>
                          {p.checked_in_at && (
                            <p className="mt-0.5 text-[11px] text-slate-400">
                              {formatTimeOnly(p.checked_in_at)}
                            </p>
                          )}
                        </div>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-600">
                          <Clock className="h-3.5 w-3.5" />
                          Pending
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-col gap-1 text-[11px] font-semibold">
                        <span
                          className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 ${
                            p.welcome_sms_sent
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          <MessageSquareCheck className="h-3 w-3" />
                          Welcome: {p.welcome_sms_sent ? "Sent" : "No"}
                        </span>
                        <span
                          className={`inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 ${
                            p.thank_you_sms_sent
                              ? "bg-indigo-50 text-indigo-700"
                              : "bg-slate-100 text-slate-400"
                          }`}
                        >
                          <MessageSquareCheck className="h-3 w-3" />
                          Thank You: {p.thank_you_sms_sent ? "Sent" : "No"}
                        </span>
                      </div>
                    </td>
                    {isStaffOrAdmin && (
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={togglingId === p.id}
                            onClick={() => handleToggleCheckIn(p)}
                            className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              p.checked_in
                                ? "border border-slate-200 text-slate-600 hover:bg-slate-100"
                                : "bg-emerald-600 text-white hover:bg-emerald-500"
                            }`}
                          >
                            {togglingId === p.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <UserCheck className="h-3.5 w-3.5" />
                            )}
                            {p.checked_in ? "Undo" : "Check In"}
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === p.id}
                            onClick={() => handleDelete(p)}
                            aria-label="Delete participant"
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Participant Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-lg font-bold text-indigo-950">
                Add Participant
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleAddParticipant} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="024 123 4567"
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Email
                </label>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Organization
                </label>
                <input
                  type="text"
                  value={newOrg}
                  onChange={(e) => setNewOrg(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={newCheckedIn}
                    onChange={(e) => setNewCheckedIn(e.target.checked)}
                    className="h-4 w-4 rounded accent-emerald-600"
                  />
                  Mark as already Checked In
                </label>
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={newSendSms}
                    onChange={(e) => setNewSendSms(e.target.checked)}
                    className="h-4 w-4 rounded accent-indigo-700"
                  />
                  Send Registration / Welcome SMS immediately
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adding}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-950 px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
                >
                  {adding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Add Attendee
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-indigo-950">
                  Bulk CSV Import
                </h3>
                <p className="text-xs text-slate-500">
                  Validates &amp; normalizes Ghana +233 numbers, skipping
                  existing duplicates.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleBulkImport} className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3">
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleCsvFileChange}
                  className="text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-950 file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white"
                />
                <button
                  type="button"
                  onClick={downloadSampleCsv}
                  className="text-xs font-semibold text-indigo-700 hover:underline"
                >
                  Download Sample CSV
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Or Paste CSV Content (headers: full_name, phone, email,
                  organization)
                </label>
                <textarea
                  rows={6}
                  required
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  placeholder={
                    "full_name,phone,email,organization\nKwame Boateng,0244556677,kwame@company.com,Acme Ltd"
                  }
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={importSendSms}
                  onChange={(e) => setImportSendSms(e.target.checked)}
                  className="h-4 w-4 rounded accent-indigo-700"
                />
                Send registration confirmation SMS to newly imported guests
              </label>

              {importResult && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                  <p className="font-bold text-indigo-950">
                    Imported: {importResult.summary.importedCount} &bull;
                    Skipped Duplicates:{" "}
                    {importResult.summary.skippedDuplicatesCount} &bull;
                    Invalid: {importResult.summary.invalidRowsCount}
                  </p>
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={importing || !csvText.trim()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-60"
                >
                  {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Run CSV Import
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
