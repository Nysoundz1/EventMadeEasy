
"use client";

import { useState } from "react";
import { Loader2, Shield, Trash2, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import type { Profile, UserRole } from "@/types/database";

const ROLES: { value: UserRole; label: string; hint: string }[] = [
  {
    value: "staff",
    label: "Staff",
    hint: "Manage events, attendees, Tablet Kiosk, and SMS",
  },
  {
    value: "organizer",
    label: "Organizer",
    hint: "Read-only reports and attendees on owned events",
  },
  {
    value: "admin",
    label: "Admin",
    hint: "Full access including Bookings and Team & Roles",
  },
];

export function TeamManagerClient({
  initialProfiles,
  currentUserId,
}: {
  initialProfiles: Profile[];
  currentUserId: string;
}) {
  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [memberToDelete, setMemberToDelete] = useState<Profile | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("staff");
  const [creating, setCreating] = useState(false);

  async function handleRoleChange(userId: string, nextRole: UserRole) {
    setUpdatingId(userId);
    try {
      const res = await fetch(`/api/admin/team/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update role.");
        return;
      }

      setProfiles((prev) =>
        prev.map((p) => (p.id === userId ? data.profile : p))
      );
      toast.success("Role updated.");
    } catch {
      toast.error("Network error updating role.");
    } finally {
      setUpdatingId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!memberToDelete) return;
    const target = memberToDelete;
    setDeletingId(target.id);
    try {
      const res = await fetch(`/api/admin/team/${target.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not delete team member.");
        return;
      }

      setProfiles((prev) => prev.filter((p) => p.id !== target.id));
      toast.success(
        `Removed ${target.full_name || target.email || "team member"}.`
      );
      setMemberToDelete(null);
    } catch {
      toast.error("Network error while deleting team member.");
    } finally {
      setDeletingId(null);
    }
  }

  function resetAddForm() {
    setFullName("");
    setEmail("");
    setPassword("");
    setRole("staff");
  }

  async function handleCreateMember(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/admin/team", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, email, password, role }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not add team member.");
        return;
      }

      setProfiles((prev) => [data.profile, ...prev]);
      toast.success(`Added ${data.profile.full_name || data.profile.email} as ${data.profile.role}.`);
      setAddOpen(false);
      resetAddForm();
    } catch {
      toast.error("Network error while creating team member.");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-indigo-950">
            Team &amp; Role Access
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Assign Admin (full access + bookings), Staff (event ops + kiosk +
            SMS), or Organizer (read-only access on owned events).
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-900"
        >
          <UserPlus className="h-4 w-4" />
          Add Team Member
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Member</th>
                <th className="px-6 py-3.5">Email</th>
                <th className="px-6 py-3.5">Joined</th>
                <th className="px-6 py-3.5 text-right">Role</th>
                <th className="px-6 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {profiles.map((p) => (
                <tr key={p.id}>
                  <td className="px-6 py-4 font-semibold text-indigo-950">
                    <div className="flex items-center gap-2">
                      <Shield className="h-4 w-4 text-emerald-600" />
                      <span>{p.full_name || "Unnamed User"}</span>
                      {p.id === currentUserId && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                          You
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-600">
                    {p.email || "—"}
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-500">
                    {new Date(p.created_at).toLocaleDateString("en-GH")}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <select
                      aria-label={`Role for ${p.email || p.id}`}
                      value={p.role}
                      disabled={
                        p.id === currentUserId ||
                        updatingId === p.id ||
                        deletingId === p.id
                      }
                      onChange={(e) =>
                        handleRoleChange(p.id, e.target.value as UserRole)
                      }
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold capitalize text-indigo-950 disabled:opacity-50"
                    >
                      {ROLES.map((r) => (
                        <option key={r.value} value={r.value}>
                          {r.value}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {p.id === currentUserId ? (
                      <span className="text-[11px] font-medium text-slate-400">
                        Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete ${p.full_name || p.email || "team member"}`}
                        disabled={deletingId === p.id || updatingId === p.id}
                        onClick={() => setMemberToDelete(p)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Team Member Confirmation Modal */}
      {memberToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Delete Team Member
                </h2>
                <p className="text-xs text-slate-500">
                  This permanently revokes their portal sign-in and role access.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close delete confirmation"
                disabled={Boolean(deletingId)}
                onClick={() => setMemberToDelete(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900">
              <p className="font-bold text-rose-950">
                {memberToDelete.full_name || "Unnamed User"}
              </p>
              <p className="mt-0.5 text-rose-800">
                {memberToDelete.email || "No email"} &bull;{" "}
                <span className="capitalize">{memberToDelete.role}</span>
              </p>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setMemberToDelete(null)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
              >
                {deletingId ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Deleting...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Member
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Team Member Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-lg">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Add Team Member
                </h2>
                <p className="text-xs text-slate-500">
                  Member can sign in right away using these credentials.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => {
                  setAddOpen(false);
                  resetAddForm();
                }}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateMember} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="team-fullname"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  id="team-fullname"
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Efua Mensah"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="team-email"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  id="team-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="member@company.com"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="team-password"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Temporary Password (min 8 characters){" "}
                  <span className="text-rose-500">*</span>
                </label>
                <input
                  id="team-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="team-role"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Assigned Role
                </label>
                <select
                  id="team-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
                >
                  {ROLES.map((r) => (
                    <option key={r.value} value={r.value}>
                      {r.label} — {r.hint}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setAddOpen(false);
                    resetAddForm();
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-950 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-900 disabled:opacity-50"
                >
                  {creating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-3.5 w-3.5" />
                      Create Member
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
