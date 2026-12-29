"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Briefcase, Settings, Users } from "lucide-react";
import { getAppById } from "@/lib/catalog";

interface Assignment {
  id: string;
  role: string;
  postLabel: string;
  business: { id: string; name: string; category: string };
}

export default function PostsPage() {
  const router = useRouter();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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
      })
      .finally(() => setLoading(false));
  }, [router]);

  const selectPost = async (a: Assignment) => {
    await fetch("/api/session/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ assignmentId: a.id }),
    });
    setActiveId(a.id);
    if (a.role === "OWNER") {
      router.push("/workspace");
    } else {
      window.open(getAppById(a.business.category).url, "_blank");
    }
  };

  return (
    <div className="min-h-screen bg-[#E3EBF0] px-4 py-10 text-[#0B5374]">
      <div className="mx-auto max-w-3xl">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Your assigned posts</h1>
            <p className="mt-1 text-sm text-[#0B5374]/65">Choose a business dashboard to open.</p>
          </div>
          <Link href="/settings" className="inline-flex items-center gap-1.5 rounded-xl border border-[#99DBE5] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B5374]">
            <Settings className="h-3.5 w-3.5" /> Settings
          </Link>
        </div>

        {loading ? (
          <div className="mt-6 space-y-3">
            {[1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-white/80" />)}
          </div>
        ) : assignments.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-[#99DBE5]/70 bg-white p-8 text-center">
            <Briefcase className="mx-auto h-8 w-8 text-[#5CB2C7]" />
            <p className="mt-2 text-sm font-semibold">No posts assigned to this number yet.</p>
            <Link href="/onboarding" className="mt-4 inline-block rounded-xl bg-[#0B5374] px-5 py-2.5 text-xs font-semibold text-white">
              Set up your own business
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {assignments.map((a) => {
              const app = getAppById(a.business.category);
              const isActive = activeId === a.id;
              return (
                <div
                  key={a.id}
                  className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border bg-white p-5 transition ${
                    isActive ? "border-[#0B5374] shadow-sm" : "border-[#99DBE5]/70"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${a.role === "OWNER" ? "bg-[#EAB308] text-[#0B5374]" : "bg-[#99DBE5]/60 text-[#0B5374]"}`}>
                        {a.role}
                      </span>
                      <span className="text-xs font-medium text-[#5CB2C7]">{a.postLabel}</span>
                    </div>
                    <h2 className="mt-1.5 text-base font-bold">{a.business.name}</h2>
                    <p className="text-xs text-[#0B5374]/60">{app.name} • {app.category}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    {a.role === "OWNER" && (
                      <button
                        onClick={() => selectPost(a)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#E3EBF0] px-3.5 py-2 text-xs font-semibold text-[#0B5374]"
                      >
                        <Users className="h-3.5 w-3.5" /> Team
                      </button>
                    )}
                    <a
                      href={app.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-xl bg-[#0B5374] px-4 py-2 text-xs font-semibold text-white"
                    >
                      Open App <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Small subtle footer link as requested */}
        <div className="mt-10 text-center">
          <Link href="/onboarding" className="text-[11px] text-[#0B5374]/55 underline underline-offset-4 hover:text-[#0B5374]">
            Own a business? Create an owner account
          </Link>
        </div>
      </div>
    </div>
  );
}
