"use client";

import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/admin/Toast";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { TableSkeleton, EmptyState, ErrorBanner } from "@/components/admin/TableChrome";
import { ADMIN_SECTIONS, parseAccess, type Access, type AccessLevel } from "@/lib/adminAccess";
import { apiDelete, apiPatch, apiPost } from "@/lib/adminApi";

type Manager = {
  id: string;
  name: string;
  username: string;
  access: Access;
  active: boolean;
  lastLoginAt: string | null;
};
type Draft = { id: string | null; name: string; username: string; password: string; access: Access };

const EMPTY: Draft = { id: null, name: "", username: "", password: "", access: {} };
const LEVELS: { value: AccessLevel | null; label: string }[] = [
  { value: null, label: "No access" },
  { value: "view", label: "View only" },
  { value: "manage", label: "Can manage" },
];

const message = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong");
const field =
  "w-full rounded-lg border border-[#e3e8ef] bg-white px-3.5 py-2.5 text-sm text-[#0c2747] outline-none focus:border-[#1d63c9]";
const primary = "rounded-lg bg-[#1d63c9] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50";
const quiet = "rounded-lg border border-[#d4d9e2] bg-white px-4 py-2.5 text-sm font-semibold text-[#33405a] hover:bg-[#f1f4f8]";

// Easy to read out on the phone: no 0/O or 1/l/I.
function randomPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from(crypto.getRandomValues(new Uint32Array(12)), (n) => letters[n % letters.length]).join("");
}

export default function AdminsPage() {
  const toast = useToast();
  const [managers, setManagers] = useState<Manager[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Manager | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/admins");
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || "Could not load managers");
      setManagers(data.admins);
      setError(null);
    } catch (err) {
      setError(message(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    async function run() {
      await load();
    }
    run();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    try {
      const { id, password, ...rest } = draft;
      if (id) {
        await apiPatch(`/api/admin/admins/${id}`, password ? { ...rest, password } : rest);
        toast.push("success", "Manager saved. They need to sign in again.");
      } else {
        await apiPost("/api/admin/admins", { ...rest, password });
        toast.push("success", "Manager added. Give them the username and password.");
      }
      setDraft(null);
      await load();
    } catch (err) {
      toast.push("error", message(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(m: Manager) {
    try {
      await apiPatch(`/api/admin/admins/${m.id}`, { active: !m.active });
      toast.push("success", m.active ? `${m.name} is switched off and signed out` : `${m.name} can sign in again`);
      await load();
    } catch (err) {
      toast.push("error", message(err));
    }
  }

  async function remove(m: Manager) {
    try {
      await apiDelete(`/api/admin/admins/${m.id}`);
      toast.push("success", "Manager deleted");
      if (draft?.id === m.id) setDraft(null);
      await load();
    } catch (err) {
      toast.push("error", message(err));
    }
  }

  function setLevel(key: (typeof ADMIN_SECTIONS)[number]["key"], level: AccessLevel | null) {
    setDraft((d) => {
      if (!d) return d;
      const access = { ...d.access };
      if (level) access[key] = level;
      else delete access[key];
      return { ...d, access };
    });
  }

  const everything = (level: AccessLevel) => parseAccess(Object.fromEntries(ADMIN_SECTIONS.map((s) => [s.key, level])));

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 font-display text-3xl font-extrabold uppercase tracking-[.01em] text-[#0c2747]">Admins<span className="bn-title">অ্যাডমিন</span></h1>
          <p className="mt-1 text-sm text-[#6b7689]">Add managers and choose what each one can see and change.</p>
        </div>
        {!draft && (
          <button onClick={() => setDraft(EMPTY)} className={primary}>
            Add manager
          </button>
        )}
      </div>

      {error && <ErrorBanner message={error} />}

      {draft && (
        <form onSubmit={save} autoComplete="off" className="mb-6 rounded-2xl border border-[#e3e8ef] bg-white p-5 sm:p-6">
          <h2 className="m-0 text-lg font-bold text-[#0c2747]">{draft.id ? "Edit manager" : "New manager"}</h2>

          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <label className="block text-xs font-semibold text-[#6b7689]">
              Name
              <input autoFocus value={draft.name} maxLength={60} onChange={(e) => setDraft({ ...draft, name: e.target.value })} className={`${field} mt-1.5`} />
            </label>
            <label className="block text-xs font-semibold text-[#6b7689]">
              Username
              <input
                value={draft.username}
                maxLength={40}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                placeholder="e.g. rahim"
                onChange={(e) => setDraft({ ...draft, username: e.target.value.toLowerCase().replace(/\s/g, "") })}
                className={`${field} mt-1.5`}
              />
            </label>
            <div>
              <label htmlFor="manager-password" className="block text-xs font-semibold text-[#6b7689]">
                {draft.id ? "New password (leave empty to keep the old one)" : "Password (at least 8 characters)"}
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  id="manager-password"
                  value={draft.password}
                  autoComplete="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  onChange={(e) => setDraft({ ...draft, password: e.target.value })}
                  className={field}
                />
                <button type="button" onClick={() => setDraft({ ...draft, password: randomPassword() })} className={quiet}>
                  Generate
                </button>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
            <h3 className="m-0 text-sm font-bold text-[#0c2747]">What can this manager do?</h3>
            <div className="flex flex-wrap gap-4 text-[13px] font-semibold text-[#1d63c9]">
              <button type="button" className="hover:underline" onClick={() => setDraft({ ...draft, access: everything("manage") })}>Allow everything</button>
              <button type="button" className="hover:underline" onClick={() => setDraft({ ...draft, access: everything("view") })}>View everything</button>
              <button type="button" className="hover:underline" onClick={() => setDraft({ ...draft, access: {} })}>Clear</button>
            </div>
          </div>

          <div className="mt-2 divide-y divide-[#e3e8ef] border-y border-[#e3e8ef]">
            {ADMIN_SECTIONS.map((s) => (
              <fieldset key={s.key} className="m-0 flex flex-col gap-2 border-none px-0 py-3 sm:flex-row sm:items-center sm:justify-between">
                <legend className="sr-only">{s.label}</legend>
                <div aria-hidden>
                  <div className="text-sm font-semibold text-[#0c2747]">{s.label} <span className="bn text-[12px] font-normal text-[#8b95a7]">{s.bn}</span></div>
                  <div className="text-xs text-[#6b7689]">{s.note}</div>
                </div>
                <div className="flex flex-none gap-1 self-start rounded-lg bg-[#f1f4f8] p-1 sm:self-auto">
                  {LEVELS.filter((l) => l.value !== "manage" || s.canManage).map((l) => {
                    const on = (draft.access[s.key] ?? null) === l.value;
                    return (
                      <label
                        key={l.label}
                        className={`cursor-pointer rounded-md px-3 py-2 text-[12.5px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[#1d63c9] ${
                          on ? (l.value ? "bg-[#1d63c9] text-white" : "bg-white text-[#0c2747] shadow-sm") : "text-[#6b7689] hover:text-[#0c2747]"
                        }`}
                      >
                        <input type="radio" name={`access-${s.key}`} checked={on} onChange={() => setLevel(s.key, l.value)} className="sr-only" />
                        {l.label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className={primary}>{saving ? "Saving…" : draft.id ? "Save changes" : "Add manager"}</button>
            <button type="button" onClick={() => setDraft(null)} className={quiet}>Cancel</button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-[#e3e8ef] bg-white">
        {loading ? (
          <TableSkeleton rows={3} cols={3} />
        ) : managers.length === 0 ? (
          <EmptyState
            title="No managers yet"
            description="Add a manager and choose which sections they can open."
            icon={
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 20c1.6-3.6 4.2-5.4 8-5.4s6.4 1.8 8 5.4" />
              </svg>
            }
          />
        ) : (
          <ul className="m-0 list-none divide-y divide-[#e3e8ef] p-0">
            {managers.map((m) => (
              <li key={m.id} className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-bold text-[#0c2747]">{m.name}</span>
                    <span className="text-[13px] text-[#6b7689]">{m.username}</span>
                    {!m.active && <span className="rounded bg-rose-50 px-2 py-0.5 text-[11.5px] font-semibold text-rose-600">Switched off</span>}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {ADMIN_SECTIONS.filter((s) => m.access[s.key]).map((s) => (
                      <span key={s.key} className="rounded bg-[#f1f4f8] px-2 py-1 text-[12px] text-[#33405a]">
                        {s.label}
                        {s.canManage && <b className="font-semibold">{m.access[s.key] === "manage" ? ": manage" : ": view"}</b>}
                      </span>
                    ))}
                  </div>
                  <div className="mt-2 text-xs text-[#6b7689]">
                    {m.lastLoginAt
                      ? `Last sign in ${new Date(m.lastLoginAt).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Asia/Dhaka" })}`
                      : "Has not signed in yet"}
                  </div>
                </div>
                <div className="flex flex-none gap-1">
                  <button
                    onClick={() => {
                      setDraft({ id: m.id, name: m.name, username: m.username, password: "", access: m.access });
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className="rounded-md px-3 py-2 text-[13px] font-semibold text-[#1d63c9] hover:bg-[#f1f4f8]"
                  >
                    Edit
                  </button>
                  <button onClick={() => toggleActive(m)} className="rounded-md px-3 py-2 text-[13px] font-semibold text-[#33405a] hover:bg-[#f1f4f8]">
                    {m.active ? "Switch off" : "Switch on"}
                  </button>
                  <button onClick={() => setConfirmDelete(m)} className="rounded-md px-3 py-2 text-[13px] font-semibold text-rose-600 hover:bg-rose-50">
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={!!confirmDelete}
        title={`Delete ${confirmDelete?.name ?? "manager"}?`}
        description="They will be signed out and can no longer log in. To pause access instead, use Switch off."
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirmDelete(null)}
        onConfirm={() => {
          if (confirmDelete) remove(confirmDelete);
          setConfirmDelete(null);
        }}
      />
    </div>
  );
}
