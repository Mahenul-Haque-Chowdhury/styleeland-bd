"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!res.ok) {
        setError("Incorrect password");
        setLoading(false);
        return;
      }
      // Keep the loading state (and its spinner) on through the redirect
      // instead of clearing it here -- otherwise the button snaps back to
      // its idle state for the beat between the response landing and the
      // dashboard actually painting, which reads as the click doing nothing.
      router.push("/management");
      router.refresh();
    } catch {
      setError("Something went wrong. Try again.");
      setLoading(false);
    }
  }

  return (
    <div style={{ fontFamily: "var(--font-manrope), var(--font-bangla), sans-serif" }} className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#0c2747] px-4 text-[#0c2747]"><div className="pointer-events-none absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-[#1d63c9]/35 blur-3xl" /><div className="pointer-events-none absolute -bottom-40 -right-24 h-[26rem] w-[26rem] rounded-full bg-[#7fb0f5]/20 blur-3xl" />
      <div className="relative w-full max-w-sm rounded-[28px] bg-white p-8 shadow-2xl">
        <div className="mb-8 flex flex-col items-center gap-3">
          <Image src="/styleeland-badge.png" alt="Stylee Land BD" width={400} height={400} className="h-20 w-20" /><span className="font-display text-[24px]">Welcome back</span>
          <span className="text-[13px] text-[#6b7689]">Sign in to the Stylee Land admin · অ্যাডমিনে লগইন করুন</span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-[#6b7689]">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#e3e8ef] bg-[#f7f9fc] px-4 py-3 text-sm text-[#0c2747] outline-none focus:border-accent/60"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={loading || !password}
            className="mt-2 flex items-center justify-center gap-2 rounded-full bg-[#0c2747] px-4 py-3 hover:bg-[#1d63c9] text-sm font-semibold text-white transition-opacity disabled:opacity-70"
          >
            {loading && (
              <svg
                className="h-4 w-4 animate-spin text-white/80"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle className="opacity-25" cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" />
                <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
            )}
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
