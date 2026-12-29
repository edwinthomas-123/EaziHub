"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Plus, Settings, Trash2, UserPlus } from "lucide-react";
import { COUNTRIES, getAppById } from "@/lib/catalog";

interface RoleItem {
  id: string;
  phone: string;
  role: string;
  postLabel: string;
}

interface Assignment {
  id: string;
  role: string;
  business: { id: string; name: string; category: string; assignments: RoleItem[] };
}

export default function WorkspacePage() {
  const router = useRouter();
  const [bizAssignment, setBizAssignment] = useState<Assignment | null>(null);
  const [loading, setLoading] = useState(true);
  const [countryIso, setCountryIso] = useState("IN");
  const [phone, setPhone] = useState("");
  const [role, setRole] = useState<"MANAGER" | "STAFF">("STAFF");
  const [postLabel, setPostLabel] = useState("Cashier");
  const [msg, setMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/me", { cache: "no-store" });
      if (!res.ok) return router.replace("/");
      const data = await res.json();
      const active =
        data.assignments.find((a: Assignment) => a.id === data.activeAssignmentId && a.role === "OWNER") ||
        data.assignments.find((a: Assignment) => a.role === "OWNER");
      if (!active) return router.replace("/posts");
      setBizAssignment(active);
      const app = getAppById(active.business.category);
      setPostLabel(app.staffPresets[1] || "Staff");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const assignMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bizAssignment) return;
    setMsg(null);
    const res = await fetch(`/api/businesses/${bizAssignment.business.id}/roles`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ phone, countryIso, role, postLabel }),
    });
    const data = await res.json();
    if (!res.ok) return setMsg(data.error || "Could not assign role.");
    setPhone("");
    setMsg(`Assigned ${postLabel} (${role}). They will see this post after verifying their WhatsApp number.`);
    load();
  };

  const removeMember = async (roleId: string) => {
    if (!bizAssignment) return;
    await fetch(`/api/businesses/${bizAssignment.business.id}/roles?roleId=${roleId}`, { method: "DELETE" });
    load();
  };

  if (loading || !bizAssignment) {
    return <div className="min-h-screen bg-[#E3EBF0] p-10 text-center text-sm text-[#0B5374]/60">Loading workspace...</div>;
  }

  const app = getAppById(bizAssignment.business.category);

  return (
    <div className="min-h-screen bg-[#E3EBF0] px-4 py-10 text-[#0B5374]">
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/posts" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#0B5374]">
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-xl font-bold">{bizAssignment.business.name}</h1>
              <p className="text-xs text-[#5CB2C7]">{app.name} • {app.category} • Owner Console</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link href="/settings" className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold">
              <Settings className="h-3.5 w-3.5" /> Settings
            </Link>
            <a href={app.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B5374] px-4 py-2 text-xs font-semibold text-white">
              Open {app.name} <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Assign Staff / Manager Form */}
        <form onSubmit={assignMember} className="rounded-2xl border border-[#99DBE5]/70 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-sm font-bold">
            <UserPlus className="h-4 w-4 text-[#5CB2C7]" /> Assign manager or staff
          </h2>
          <p className="mt-1 text-xs text-[#0B5374]/60">
            Enter their WhatsApp number. When they sign in with Reverse OTP, this post appears automatically.
          </p>

          <div className="mt-4 grid gap-3 sm:grid-cols-4">
            <select value={countryIso} onChange={(e) => setCountryIso(e.target.value)} className="rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/30 px-3 py-2 text-xs font-medium">
              {COUNTRIES.map((c) => <option key={c.iso} value={c.iso}>{c.label}</option>)}
            </select>
            <input required placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/30 px-3 py-2 font-mono text-xs" />
            <select value={role} onChange={(e) => setRole(e.target.value as "MANAGER" | "STAFF")} className="rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/30 px-3 py-2 text-xs font-semibold">
              <option value="MANAGER">Manager</option>
              <option value="STAFF">Staff</option>
            </select>
            <select value={postLabel} onChange={(e) => setPostLabel(e.target.value)} className="rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/30 px-3 py-2 text-xs font-semibold">
              {app.staffPresets.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>

          <button type="submit" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#EAB308] px-5 py-2.5 text-xs font-bold text-[#0B5374]">
            <Plus className="h-3.5 w-3.5" /> Assign Post
          </button>

          {msg && <p className="mt-3 text-xs font-semibold text-[#0B5374]">{msg}</p>}
        </form>

        {/* Current Team */}
        <div className="rounded-2xl border border-[#99DBE5]/70 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-bold">Assigned team ({bizAssignment.business.assignments.length})</h2>
          <div className="mt-3 divide-y divide-[#E3EBF0]">
            {bizAssignment.business.assignments.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-3 text-xs">
                <div>
                  <span className="font-mono font-bold">+{m.phone}</span>
                  <span className="ml-2 rounded-full bg-[#E3EBF0] px-2.5 py-0.5 text-[10px] font-bold">{m.role}</span>
                  <span className="ml-2 text-[#5CB2C7]">{m.postLabel}</span>
                </div>
                {m.role !== "OWNER" && (
                  <button onClick={() => removeMember(m.id)} className="text-red-500 hover:text-red-700" aria-label="Remove member">
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
