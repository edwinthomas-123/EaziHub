"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ExternalLink, Loader2, ShieldCheck } from "lucide-react";
import { COUNTRIES } from "@/lib/catalog";

export default function UnifiedLoginPage() {
  const router = useRouter();
  const [countryIso, setCountryIso] = useState("IN");
  const [phone, setPhone] = useState("");
  const [phase, setPhase] = useState<"idle" | "starting" | "waiting" | "verified" | "expired" | "error">("idle");
  const [error, setError] = useState<string | null>(null);
  const [waUrl, setWaUrl] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const genRef = useRef(0);

  useEffect(() => {
    fetch("/api/me").then((r) => {
      if (r.ok) {
        r.json().then((d) => {
          router.replace(d.assignments?.length ? "/posts" : "/onboarding");
        });
      }
    }).catch(() => {});
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [router]);

  const handleStart = async (e: React.FormEvent) => {
    e.preventDefault();
    const myGen = ++genRef.current;
    if (timerRef.current) clearTimeout(timerRef.current);
    setError(null);
    setWaUrl(null);
    setPhase("starting");

    try {
      const res = await fetch("/api/auth/reverse-otp/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.trim(), countryIso }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create verification link.");
        setPhase("error");
        return;
      }

      setWaUrl(data.url);
      setPhase("waiting");
      const deadline = Date.now() + data.expires_in * 1000;

      const poll = async () => {
        if (myGen !== genRef.current) return;
        try {
          const s = await fetch(`/api/auth/reverse-otp/status/${data.id}`, {
            headers: { Authorization: `Bearer ${data.poll_token}` },
            cache: "no-store",
          });
          if (s.ok) {
            const st = await s.json();
            if (myGen !== genRef.current) return;
            if (st.status === "verified") {
              setPhase("verified");
              setWaUrl(null);
              const done = await fetch("/api/auth/reverse-otp/complete", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: data.id, poll_token: data.poll_token }),
              });
              const result = await done.json();
              if (!done.ok) {
                setError(result.error || "Could not complete sign-in.");
                setPhase("error");
                return;
              }
              router.push(result.redirectTo || "/onboarding");
              return;
            }
            if (st.status === "expired") {
              setPhase("expired");
              setWaUrl(null);
              return;
            }
          }
        } catch {}
        if (myGen !== genRef.current) return;
        if (Date.now() > deadline + 5000) {
          setPhase("expired");
          setWaUrl(null);
          return;
        }
        timerRef.current = setTimeout(poll, 3000);
      };

      poll();
    } catch {
      setError("Network error. Please try again.");
      setPhase("error");
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#E3EBF0] px-4 py-12 text-[#0B5374]">
      <div className="w-full max-w-md rounded-3xl border border-[#99DBE5]/70 bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B5374] text-sm font-black text-[#EAB308]">
            EB
          </div>
          <span className="text-sm font-extrabold tracking-tight text-[#0B5374]">EaziBusiness</span>
        </div>

        <h1 className="mt-6 text-2xl font-bold tracking-tight text-[#0B5374]">
          Sign in with WhatsApp
        </h1>
        <p className="mt-1.5 text-sm text-[#0B5374]/65">
          One login for owners, managers, and staff. Send a one-time code from your WhatsApp — no SMS OTP is sent.
        </p>

        <form onSubmit={handleStart} className="mt-6 space-y-3.5">
          <div>
            <label className="text-xs font-semibold text-[#0B5374]/75">Country</label>
            <select
              value={countryIso}
              onChange={(e) => setCountryIso(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/35 px-3.5 py-2.5 text-sm font-medium outline-none focus:border-[#0B5374]"
            >
              {COUNTRIES.map((c) => (
                <option key={c.iso} value={c.iso}>{c.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-semibold text-[#0B5374]/75">WhatsApp number</label>
            <input
              type="tel"
              required
              placeholder="9847011223"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 w-full rounded-xl border border-[#99DBE5] bg-[#E3EBF0]/35 px-3.5 py-2.5 font-mono text-sm outline-none focus:border-[#0B5374]"
            />
          </div>

          <button
            type="submit"
            disabled={phase === "starting" || !phone.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#0B5374] py-3 text-sm font-semibold text-white transition hover:bg-[#0B5374]/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {phase === "starting" && <Loader2 className="h-4 w-4 animate-spin" />}
            {phase === "waiting" ? "Generate a new link" : "Continue with WhatsApp"}
          </button>
        </form>

        {waUrl && phase === "waiting" && (
          <div className="mt-5 rounded-2xl border border-[#5CB2C7]/60 bg-[#99DBE5]/20 p-4">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#EAB308] py-3 text-sm font-bold text-[#0B5374] transition hover:brightness-95"
            >
              Open WhatsApp &amp; press Send <ExternalLink className="h-4 w-4" />
            </a>
            <p className="mt-2.5 flex items-center justify-center gap-2 text-xs text-[#0B5374]/75">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#5CB2C7]" />
              Waiting for WhatsApp verification (expires in 10 min)...
            </p>
          </div>
        )}

        {phase === "verified" && (
          <div className="mt-5 flex items-center gap-2 rounded-xl bg-[#99DBE5]/35 px-4 py-3 text-sm font-semibold text-[#0B5374]">
            <CheckCircle2 className="h-5 w-5 text-[#0B5374]" />
            Verified. Opening your workspace...
          </div>
        )}

        {phase === "expired" && (
          <p className="mt-4 text-xs font-semibold text-amber-700">
            Challenge expired. Generate a fresh verification link or contact support for an alternative method.
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </p>
        )}

        <div className="mt-6 flex items-start gap-2 border-t border-[#E3EBF0] pt-4 text-[11px] leading-relaxed text-[#0B5374]/60">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#5CB2C7]" />
          <span>
            Verified strictly via official Meta WhatsApp Cloud API inbound sender number (never from usernames or BSUIDs). If your number is hidden by WhatsApp privacy settings, verification stays pending and an alternative method is required.
          </span>
        </div>
      </div>

      <p className="mt-5 text-[11px] text-[#0B5374]/55">
        Inbound-only flow sends no outbound OTP. Meta pricing, hosting &amp; fallback limits apply.
      </p>
    </div>
  );
}
