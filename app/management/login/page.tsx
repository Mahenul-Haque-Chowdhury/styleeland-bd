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
    <div className="flex min-h-screen items-center justify-center bg-[#F4F4F5] px-4 text-[#18181B]">
      <div className="w-full max-w-sm rounded-2xl border border-[#E4E4E7] bg-white p-8">
        <div className="mb-8 flex flex-col items-center gap-3">
          <Image src="/styleeland-logo.png" alt="Stylee Land" width={2172} height={724} className="h-9 w-auto" />
          <span className="text-[10px] font-bold uppercase tracking-[.2em] text-[#71717A]">Admin Login</span>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="password" className="mb-1.5 block text-xs font-medium text-[#71717A]">
              Password
            </label>
            <input
              id="password"
              type="password"
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-[#E4E4E7] bg-white px-3.5 py-2.5 text-sm text-[#18181B] outline-none focus:border-accent/60"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-sm text-rose-600">{error}</p>}

          <button
            type="submit"
            disabled={loading || !password}
            className="mt-2 flex items-center justify-center gap-2 rounded-lg bg-accent px-3.5 py-2.5 text-sm font-semibold text-white transition-opacity disabled:opacity-70"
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
