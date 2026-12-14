"use client";

export async function markAdminSectionSeen(section: "orders" | "failed-orders", seenThrough: string) {
  try {
    const res = await fetch("/api/admin/notifications", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ section, seenThrough }),
    });
    if (res.ok) window.dispatchEvent(new Event("admin-notifications-changed"));
  } catch { /* A temporary network failure leaves the badge unread. */ }
}
