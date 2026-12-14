"use client";

import { useCallback, useEffect, useRef } from "react";
import { isValidBdPhone } from "./phoneInput";
import { createCheckoutId, isCheckoutId, type CheckoutDraft } from "./incompleteOrders";

const KEY = "styleeland-checkout-attempt";

export function useCheckoutTracking(draft: CheckoutDraft, enabled: boolean) {
  const id = useRef<string | null>(null);
  const done = useRef(false);
  const latest = useRef<CheckoutDraft | null>(null);
  const saved = useRef("");
  const inFlight = useRef(new Set<string>());
  const revision = useRef(0);

  const getId = useCallback(() => {
    if (!id.current) {
      try {
        const stored = sessionStorage.getItem(KEY);
        if (isCheckoutId(stored)) id.current = stored;
      } catch { /* Private browsing can disable storage. */ }
      id.current ??= createCheckoutId() ?? null;
      if (id.current) {
        try { sessionStorage.setItem(KEY, id.current); } catch { /* In-memory fallback. */ }
      }
    }
    return id.current ?? undefined;
  }, []);

  const flush = useCallback((leaving = false) => {
    const snapshot = latest.current;
    if (done.current || !snapshot || !isValidBdPhone(snapshot.phone) || !snapshot.items.length) return;
    const signature = JSON.stringify(snapshot);
    if (saved.current === signature || inFlight.current.has(signature)) return;
    revision.current = Math.max(Date.now(), revision.current + 1);
    const attemptId = getId();
    if (!attemptId) return;
    const body = JSON.stringify({ ...snapshot, id: attemptId, revision: revision.current });
    if (leaving && navigator.sendBeacon?.("/api/incomplete-orders", new Blob([body], { type: "application/json" }))) return;
    inFlight.current.add(signature);
    void fetch("/api/incomplete-orders", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true })
      .then((res) => { if (res.ok) saved.current = signature; })
      .catch(() => {})
      .finally(() => inFlight.current.delete(signature));
  }, [getId]);

  // The serialized snapshot keeps rerenders from restarting the timer when
  // an unchanged items array is recreated by a form.
  const serialized = JSON.stringify(draft);
  useEffect(() => {
    latest.current = enabled ? JSON.parse(serialized) as CheckoutDraft : null;
    if (!enabled) return;
    const timer = window.setTimeout(() => flush(), 700);
    return () => clearTimeout(timer);
  }, [serialized, enabled, flush]);

  useEffect(() => {
    const leave = () => flush(true);
    const blur = () => flush();
    const visibility = () => { if (document.visibilityState === "hidden") leave(); };
    window.addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("focusout", blur);
    const retry = window.setInterval(blur, 15000);
    return () => {
      leave();
      clearInterval(retry);
      window.removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("focusout", blur);
    };
  }, [flush]);

  const complete = useCallback(() => {
    done.current = true;
    try { sessionStorage.removeItem(KEY); } catch { /* Storage unavailable. */ }
  }, []);

  return { getId, complete };
}
