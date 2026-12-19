"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { apiPost } from "@/lib/adminApi";
import { COURIER_STATUS_LABELS, trackingUrl } from "@/lib/courierLabels";

type Row = {
  id: string; ref: string; name: string; phone: string; addr: string; productName: string; size: string; color?: string; qty: number;
  total: string; deliveryFee: number; codAmount: number; status: string; createdAt: string;
  courierConsignmentId: string | null; courierTrackingCode: string | null; courierStatus: string | null;
  courierSentAt: string | null; courierCheckedAt: string | null;
};
type Data = { configured: boolean; ready: Row[]; pending: Row[]; sent: Row[]; balance: number | null; balanceError: string | null };
type Tab = "ready" | "pending" | "sent";
type Result = { id: string; ref: string; ok: boolean; message?: string };

const TABS: { key: Tab; label: string; bn: string; empty: string; emptyBn: string }[] = [
  { key: "ready", label: "Ready to send", bn: "পাঠানো বাকি", empty: "No confirmed orders waiting", emptyBn: "পাঠানোর মতো কোনো অর্ডার নেই" },
  { key: "pending", label: "Not confirmed yet", bn: "কনফার্ম হয়নি", empty: "No orders waiting for confirmation", emptyBn: "কনফার্ম বাকি নেই" },
  { key: "sent", label: "Sent", bn: "পাঠানো হয়েছে", empty: "Nothing sent yet", emptyBn: "এখনো কোনো অর্ডার পাঠানো হয়নি" },
];

const toneCls: Record<string, string> = {
  gray: "bg-[#eef1f5] text-[#4e5768]",
  blue: "bg-[#e6eefb] text-[#1d63c9]",
  green: "bg-[#e3f5ee] text-[#0f7d61]",
  amber: "bg-[#fdf1de] text-[#9a5b06]",
  red: "bg-[#fde8ea] text-[#b4232f]",
};

function fmtDate(s: string | null) {
  if (!s) return "-";
  return new Date(s).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Dhaka" });
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (state === "idle") return;
    const timer = setTimeout(() => setState("idle"), 1500);
    return () => clearTimeout(timer);
  }, [state]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setState("copied");
    } catch {
      setState("failed");
    }
  }

  return (
    <button
      type="button"
      onClick={() => void copy()}
      aria-label={`Copy ${label} ${value}`}
      className={`shrink-0 rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
        state === "copied"
          ? "border-[#bfe6d8] bg-[#e3f5ee] text-[#0f7d61]"
          : state === "failed"
            ? "border-rose-200 bg-rose-50 text-rose-600"
            : "border-[#d5dce6] bg-white text-[#4e5768] hover:bg-[#f4f6f9]"
      }`}
    >
      <span aria-live="polite">{state === "copied" ? "Copied" : state === "failed" ? "Not copied" : "Copy"}</span>
    </button>
  );
}

export default function CourierPage() {
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("ready");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<Result[] | null>(null);

  const [reloadKey, setReloadKey] = useState(0);
  const reload = useCallback(() => setReloadKey((k) => k + 1), []);

  // Same pattern as the other admin pages: fetch in a deferred callback so
  // setState never runs synchronously inside the effect body.
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        setError(null);
        const res = await fetch("/api/admin/courier", { cache: "no-store", signal: controller.signal });
        const json = await res.json().catch(() => null);
        if (!res.ok || !json) throw new Error(json?.error || "Could not load courier data");
        setData(json as Data);
      } catch (e) {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : "Could not load");
      }
    }, 0);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [reloadKey]);

  const rows = useMemo(() => (data ? data[tab] : []), [data, tab]);
  const allSelected = rows.length > 0 && rows.every((r) => selected.has(r.id));

  function toggle(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  async function run(action: "send" | "refresh" | "unlink", ids: string[]) {
    if (ids.length === 0) return;
    if (
      action === "unlink" &&
      !confirm(`Remove ${ids.length} order(s) from Sent?\n\nOnly do this if you already deleted the parcel in Steadfast. This does not delete it there. The order goes back to Ready to send.`)
    )
      return;
    if (action === "send" && !confirm(`Send ${ids.length} order(s) to Steadfast? · ${ids.length}টি অর্ডার স্টেডফাস্টে পাঠাবেন?`)) return;
    setBusy(true);
    setResults(null);
    try {
      const res = await apiPost<{ results: Result[] }>("/api/admin/courier", { action, orderIds: ids });
      setResults(res.results);
      setSelected(new Set());
      reload();
      window.dispatchEvent(new Event("admin-notifications-changed"));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Request failed");
    } finally {
      setBusy(false);
    }
  }

  const failed = results?.filter((r) => !r.ok) ?? [];
  const okCount = results ? results.length - failed.length : 0;

  return (
    <div className="p-4 sm:p-8 sm:pt-6">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl text-[#0c2747]">
            Courier<span className="bn-title">কুরিয়ার</span>
          </h1>
          <p className="mt-1 text-sm text-[#6b7689]">
            Send orders to Steadfast and track delivery · <span className="bn">স্টেডফাস্টে অর্ডার পাঠান ও ট্র্যাক করুন</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-2xl border border-[#e3e8ef] bg-white px-5 py-3">
            <div className="text-[11.5px] text-[#6b7689]">
              Steadfast balance · <span className="bn">ব্যালেন্স</span>
            </div>
            <div className="mt-0.5 text-[20px] font-bold tabular-nums text-[#0c2747]">
              {data?.balance != null ? `Tk ${data.balance.toLocaleString("en-US")}` : "-"}
            </div>
          </div>
        </div>
      </div>

      {data && !data.configured && (
        <div className="mb-6 rounded-2xl border border-amber-300/60 bg-amber-50 p-4 text-[13.5px] leading-relaxed text-amber-800">
          <b>Steadfast is not connected yet · <span className="bn">স্টেডফাস্ট এখনো যুক্ত হয়নি</span></b>
          <br />
          Add your API key and secret from the Steadfast merchant panel to <code>.env</code>:{" "}
          <code>STEADFAST_API_KEY</code> and <code>STEADFAST_SECRET_KEY</code>, then restart the server.
        </div>
      )}
      {data?.balanceError && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[13.5px] text-rose-700">
          Could not reach Steadfast: {data.balanceError}
        </div>
      )}
      {error && <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-[13.5px] text-rose-700">{error}</div>}
      {results && (
        <div className={`mb-6 rounded-2xl border p-4 text-[13.5px] ${failed.length ? "border-amber-300/60 bg-amber-50 text-amber-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
          {okCount} done · <span className="bn">{okCount}টি সফল</span>
          {failed.length > 0 && (
            <ul className="m-0 mt-2 pl-5">
              {failed.map((f) => (
                <li key={f.id}>
                  <b>{f.ref}</b>: {f.message}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <div className="rounded-2xl border border-[#e3e8ef] bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3e8ef] p-3">
          <div className="flex rounded-full bg-[#f1f4f8] p-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => {
                  setTab(t.key);
                  setSelected(new Set());
                }}
                className={`rounded-full border-none px-4 py-2 text-[13px] font-semibold transition-colors ${tab === t.key ? "bg-white text-[#0c2747] shadow-sm" : "bg-transparent text-[#6b7689]"}`}
              >
                {t.label}{" "}
                <span className="bn font-normal opacity-70">· {t.bn}</span>{" "}
                <span className="ml-1 rounded-full bg-[#e6eefb] px-2 py-0.5 text-[11px] text-[#1d63c9]">
                  {data ? data[t.key].length : 0}
                </span>
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button
              onClick={reload}
              disabled={busy}
              className="rounded-full border border-[#e3e8ef] bg-white px-4 py-2 text-[13px] font-semibold text-[#0c2747] disabled:opacity-50"
            >
              Reload · <span className="bn">রিলোড</span>
            </button>
            {tab === "ready" ? (
              <button
                onClick={() => void run("send", [...selected])}
                disabled={busy || selected.size === 0 || !data?.configured}
                className="rounded-full border-none bg-[#0c2747] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#1d63c9] disabled:opacity-40"
              >
                {busy ? "Sending…" : `Send to Steadfast (${selected.size})`} · <span className="bn">পাঠান</span>
              </button>
            ) : tab === "sent" ? (
              <>
              <button
                onClick={() => void run("unlink", [...selected])}
                disabled={busy || selected.size === 0}
                title="Use this after deleting a parcel in Steadfast"
                className="rounded-full border border-rose-200 bg-white px-4 py-2 text-[13px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-40"
              >
                Remove from Sent ({selected.size}) · <span className="bn">সরান</span>
              </button>
              <button
                onClick={() => void run("refresh", selected.size ? [...selected] : rows.map((r) => r.id))}
                disabled={busy || rows.length === 0 || !data?.configured}
                className="rounded-full border-none bg-[#0c2747] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#1d63c9] disabled:opacity-40"
              >
                {busy ? "Updating…" : selected.size ? `Update status (${selected.size})` : "Update all statuses"} ·{" "}
                <span className="bn">স্ট্যাটাস আপডেট</span>
              </button>
              </>
            ) : null}
          </div>
        </div>

        {tab === "pending" && rows.length > 0 && (
          <p className="m-0 border-b border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
            Call the customer first. When you mark the order Confirmed on the Orders page, it moves to Ready to send.
            <span className="bn block">আগে কাস্টমারকে কল করুন। অর্ডার Confirmed করলে এটি পাঠানোর তালিকায় চলে আসবে।</span>
          </p>
        )}

        {!data ? (
          <div className="p-10 text-center text-sm text-[#6b7689]">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="p-12 text-center">
            <div className="font-display text-[19px] text-[#0c2747]">
              {TABS.find((t) => t.key === tab)?.empty}
            </div>
            <div className="bn mt-1 text-[13px] text-[#8b95a7]">
              {TABS.find((t) => t.key === tab)?.emptyBn}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-sm">
              <thead>
                <tr className="text-left text-[11.5px] text-[#6b7689]">
                  {tab !== "pending" && <th className="w-10 px-4 py-3">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={() => setSelected(allSelected ? new Set() : new Set(rows.map((r) => r.id)))}
                      aria-label="Select all"
                    />
                  </th>}
                  <th className="px-4 py-3">Order · <span className="bn">অর্ডার</span></th>
                  <th className="px-4 py-3">Customer · <span className="bn">কাস্টমার</span></th>
                  <th className="px-4 py-3">Address · <span className="bn">ঠিকানা</span></th>
                  <th className="px-4 py-3">COD · <span className="bn">টাকা</span></th>
                  {tab !== "sent" ? (
                    <th className="px-4 py-3">Placed · <span className="bn">তারিখ</span></th>
                  ) : (
                    <>
                      <th className="px-4 py-3">Tracking · <span className="bn">ট্র্যাকিং</span></th>
                      <th className="px-4 py-3">Delivery · <span className="bn">ডেলিভারি</span></th>
                    </>
                  )}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const st = COURIER_STATUS_LABELS[r.courierStatus ?? ""] ?? (r.courierStatus ? { en: r.courierStatus, bn: "", tone: "gray" as const } : null);
                  return (
                    <tr key={r.id} className="border-t border-[#e3e8ef] align-top">
                      {tab !== "pending" && <td className="px-4 py-3.5">
                        <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} aria-label={`Select ${r.ref}`} />
                      </td>}
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#1d63c9]">{r.ref}</div>
                        <div className="mt-0.5 text-[12px] text-[#6b7689]">
                          {r.productName} · {r.size}{r.color ? ` · ${r.color}` : ""} × {r.qty}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="text-[#0c2747]">{r.name}</div>
                        <div className="mt-0.5 text-[12px] text-[#6b7689]">{r.phone}</div>
                      </td>
                      <td className="max-w-[260px] px-4 py-3.5 text-[13px] text-[#4e5768]">{r.addr}</td>
                      <td className="px-4 py-3.5 font-semibold tabular-nums text-[#0c2747]">Tk {r.codAmount.toLocaleString("en-US")}</td>
                      {tab !== "sent" ? (
                        <td className="px-4 py-3.5 text-[12.5px] text-[#6b7689]">{fmtDate(r.createdAt)}</td>
                      ) : (
                        <>
                          <td className="px-4 py-3.5">
                            {r.courierTrackingCode ? (
                              <div className="flex items-center gap-2 whitespace-nowrap">
                                <a href={trackingUrl(r.courierTrackingCode)} target="_blank" rel="noreferrer" className="font-semibold text-[#1d63c9] hover:underline">
                                  {r.courierTrackingCode}
                                </a>
                                <CopyButton value={r.courierTrackingCode} label="tracking number" />
                              </div>
                            ) : (
                              "-"
                            )}
                            {r.courierConsignmentId && (
                              <div className="mt-1.5 flex items-center gap-2 whitespace-nowrap text-[11.5px] text-[#8b95a7]">
                                <span>CID {r.courierConsignmentId}</span>
                                <CopyButton value={r.courierConsignmentId} label="CID" />
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            {st && (
                              <span className={`inline-block rounded-full px-2.5 py-1 text-[11.5px] font-semibold ${toneCls[st.tone]}`}>
                                {st.en}
                                {st.bn && <span className="bn font-normal"> · {st.bn}</span>}
                              </span>
                            )}
                            <div className="mt-1 text-[11.5px] text-[#8b95a7]">Checked {fmtDate(r.courierCheckedAt)}</div>
                          </td>
                        </>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
