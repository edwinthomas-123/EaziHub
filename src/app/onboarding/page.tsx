"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  Check,
  Clock,
  Gift,
  Palette,
  Printer,
  QrCode,
  Receipt,
  ScanSearch,
  Scissors,
  Shirt,
  ShoppingBag,
  UtensilsCrossed,
  Wrench,
} from "lucide-react";
import { BUSINESS_CATALOG } from "@/lib/catalog";

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  eazidine: UtensilsCrossed,
  eaziorder: Palette,
  eazistore: ShoppingBag,
  eazibill: Receipt,
  eazitailor: Scissors,
  eazibook: CalendarClock,
  eazirepair: Wrench,
  eazilaundry: Shirt,
  eaziprints: Printer,
  eaziloyalty: Gift,
  eaziattend: Clock,
  eaziqr: QrCode,
  eaziqa: ScanSearch,
};

function capFirst(v: string) {
  return v ? v.charAt(0).toUpperCase() + v.slice(1) : "";
}

export default function OnboardingPage() {
  const router = useRouter();
  const [selectedId, setSelectedId] = useState<string>("");
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || name.trim().length < 2) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/businesses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: capFirst(name.trim()), category: selectedId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create business.");
        return;
      }
      router.push("/workspace");
    } catch {
      setError("Network error while creating business.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E3EBF0] px-4 py-10 text-[#0B5374]">
      <div className="mx-auto max-w-4xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#5CB2C7]">Own a business?</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
              Choose your business type
            </h1>
            <p className="mt-1 text-sm text-[#0B5374]/65">
              Select the workspace you run. You can assign managers and staff by phone number next.
            </p>
          </div>
          <Link href="/posts" className="hidden items-center gap-1 text-xs font-semibold text-[#5CB2C7] hover:text-[#0B5374] sm:inline-flex">
            <ArrowLeft className="h-3.5 w-3.5" /> Back
          </Link>
        </div>

        {/* Clean block-by-block icon grid of all 13 business types */}
        <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {BUSINESS_CATALOG.map((app) => {
            const Icon = ICONS[app.id] || ShoppingBag;
            const active = selectedId === app.id;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => setSelectedId(app.id)}
                className={`relative flex flex-col items-start rounded-2xl border p-4 text-left transition ${
                  active
                    ? "border-[#0B5374] bg-[#0B5374] text-white shadow-md"
                    : "border-[#99DBE5]/70 bg-white text-[#0B5374] hover:border-[#5CB2C7]"
                }`}
              >
                {active && (
                  <span className="absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full bg-[#EAB308] text-[#0B5374]">
                    <Check className="h-3.5 w-3.5 stroke-[3]" />
                  </span>
                )}
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${active ? "bg-white/15 text-[#EAB308]" : "bg-[#E3EBF0] text-[#0B5374]"}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <p className="mt-3 text-sm font-bold">{app.category}</p>
                <p className={`mt-0.5 text-[11px] leading-snug ${active ? "text-[#99DBE5]" : "text-[#0B5374]/60"}`}>
                  {app.name} — {app.desc}
                </p>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleCreate} className="mt-6 flex flex-col gap-3 rounded-2xl border border-[#99DBE5]/70 bg-white p-5 shadow-sm sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="text-xs font-semibold text-[#0B5374]/75">Business name (first letter auto-capitalized)</label>
            <input
              required
              placeholder="e.g. Royal bakery"
              value={name}
              onChange={(e) => setName(capFirst(e.target.value))}
              className="mt-1 w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/35 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#0B5374]"
            />
          </div>
          <button
            type="submit"
            disabled={saving || !selectedId || name.trim().length < 2}
            className="rounded-xl bg-[#EAB308] px-6 py-2.5 text-sm font-bold text-[#0B5374] transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Creating..." : "Create owner account"}
          </button>
        </form>

        {error && <p className="mt-3 text-xs font-semibold text-red-600">{error}</p>}
      </div>
    </div>
  );
}
