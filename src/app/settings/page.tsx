"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Check, LogOut, Plus, Trash2 } from "lucide-react";

interface Assignment {
  id: string;
  role: string;
  postLabel: string;
  business: { id: string; name: string; category: string };
}

export default function SettingsPage() {
  const router = useRouter();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [phoneMasked, setPhoneMasked] = useState("");

  useEffect(() => {
    fetch("/api/me")
      .then((r) => {
        if (!r.ok) {
          router.replace("/");
          return null;
        }
        return r.json();
      })
      .then((d) => {
        if (!d) return;
        setAssignments(d.assignments || []);
        setActiveId(d.activeAssignmentId);
        setPhoneMasked(d.user?.phoneMasked || "");
      });
  }, [router]);

  const switchRole = async (id: string) => {
    await fetch("/api/session/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId: id }),
    });
    setActiveId(id);
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/");
  };

  const deleteAccount = async () => {
    if (!confirm("Permanently delete your account, sessions, and owned businesses?")) return;
    await fetch("/api/account/delete", { method: "POST" });
    router.replace("/");
  };

  return (
    <div className="min-h-screen bg-[#E3EBF0] px-4 py-10 text-[#0B5374]">
      <div className="mx-auto max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <Link href="/posts" className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-[#0B5374]">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold">Account &amp; Role Switcher</h1>
            <p className="font-mono text-xs text-[#5CB2C7]">Verified: {phoneMasked}</p>
          </div>
        </div>

        {/* Switch across ALL posts held */}
        <div className="rounded-2xl border border-[#99DBE5]/70 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-bold">Switch active post</h2>
          <p className="mt-1 text-xs text-[#0B5374]/60">Switch seamlessly between any Owner, Manager, or Staff post assigned to your number.</p>

          <div className="mt-4 space-y-2">
            {assignments.map((a) => {
              const active = a.id === activeId;
              return (
                <button
                  key={a.id}
                  onClick={() => switchRole(a.id)}
                  className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs transition ${
                    active ? "border-[#0B5374] bg-[#0B5374] text-white" : "border-[#E3EBF0] bg-[#E3EBF0]/35 hover:border-[#5CB2C7]"
                  }`}
                >
                  <div>
                    <p className="font-bold">{a.business.name}</p>
                    <p className={active ? "text-[#99DBE5]" : "text-[#5CB2C7]"}>{a.role} • {a.postLabel}</p>
                  </div>
                  {active && <Check className="h-4 w-4 text-[#EAB308]" />}
                </button>
              );
            })}
          </div>

          <Link href="/onboarding" className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#EAB308] px-4 py-2 text-xs font-bold text-[#0B5374]">
            <Plus className="h-3.5 w-3.5" /> Own a business? Create owner account
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#99DBE5]/70 bg-white p-5 shadow-sm">
          <button onClick={logout} className="inline-flex items-center gap-1.5 rounded-xl bg-[#E3EBF0] px-4 py-2 text-xs font-semibold text-[#0B5374]">
            <LogOut className="h-3.5 w-3.5" /> Sign out
          </button>
          <button onClick={deleteAccount} className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-4 py-2 text-xs font-semibold text-red-600">
            <Trash2 className="h-3.5 w-3.5" /> Delete account &amp; data
          </button>
        </div>
      </div>
    </div>
  );
}
