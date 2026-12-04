"use client";

import { useState } from "react";
import { Shield } from "lucide-react";
import { toast } from "sonner";
import type { Profile, UserRole } from "@/types/database";

const ROLES: UserRole[] = ["admin", "staff", "organizer"];

export function TeamManagerClient({
  initialProfiles,
  currentUserId,
}: {
  initialProfiles: Profile[];
  currentUserId: string;
}) {
  const [profiles, setProfiles] = useState<Profile[]>(initialProfiles);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function handleRoleChange(userId: string, role: UserRole) {
    setUpdatingId(userId);
    try {
      const res = await fetch(`/api/admin/team/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-indigo-950">
          Team &amp; Role Access
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Assign Admin (full access + bookings), Staff (event ops + kiosk +
          SMS), or Organizer (read-only access on owned events).
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-6 py-3.5">Member</th>
                <th className="px-6 py-3.5">Email</th>
                <th className="px-6 py-3.5">Joined</th>
                <th className="px-6 py-3.5 text-right">Role</th>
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
                      disabled={p.id === currentUserId || updatingId === p.id}
                      onChange={(e) =>
                        handleRoleChange(p.id, e.target.value as UserRole)
                      }
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold capitalize text-indigo-950 disabled:opacity-50"
                    >
                      {ROLES.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
