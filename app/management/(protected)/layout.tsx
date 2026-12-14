"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ToastProvider } from "@/components/admin/Toast";
import "./admin.css";

const sectionTones: Record<string, string> = {
  "/management": "blue", "/management/analytics": "teal", "/management/orders": "blue",
  "/management/failed-orders": "amber", "/management/products": "green",
  "/management/categories": "amber", "/management/groups": "rose",
  "/management/frontend": "teal", "/management/customers": "violet",
};

const navItems = [
  { href: "/management", label: "Dashboard", icon: "M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6V11h-6v9Zm0-16v5h6V4h-6Z" },
  { href: "/management/analytics", label: "Analytics", icon: "M4 20V10 M10 20V4 M16 20v-7 M22 20H2" },
  { href: "/management/orders", label: "Orders", icon: "M4 7h16l-1.4 13H5.4L4 7Z M9 7V5.5a3 3 0 0 1 6 0V7" },
  { href: "/management/failed-orders", label: "Failed Order Tracking", icon: "M12 8v5 M12 17h.01 M10 3 2 19h20L14 3h-4Z" },
  { href: "/management/products", label: "Products", icon: "M4 7l8-4 8 4v10l-8 4-8-4V7Z M4 7l8 4 8-4 M12 11v10" },
  { href: "/management/categories", label: "Categories", icon: "M4 6h7V4H4v2Zm9 0h7V4h-7v2ZM4 13h7v-2H4v2Zm9 0h7v-2h-7v2ZM4 20h7v-2H4v2Zm9 0h7v-2h-7v2Z" },
  { href: "/management/groups", label: "Groups", icon: "M7 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20c.6-3.2 2.6-5 6-5M15 20c.6-3.2 2.6-5 6-5" },
  { href: "/management/frontend", label: "Frontend", icon: "M4 5h16v11H4V5Zm0 14h16 M8 9l2.5 3L14 8l4 6" },
  { href: "/management/customers", label: "Customers", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 20c1.6-3.6 4.2-5.4 8-5.4s6.4 1.8 8 5.4" },
];

export default function ManagementLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [navOpen, setNavOpen] = useState(false);
  const [notifications, setNotifications] = useState({ orders: 0, failedOrders: 0 });

  useEffect(() => {
    let cancelled = false;
    let pending = false;
    let refreshAgain = false;
    const refresh = async () => {
      if (document.visibilityState !== "visible") return;
      if (pending) { refreshAgain = true; return; }
      pending = true;
      try {
        const res = await fetch("/api/admin/notifications");
        if (res.ok) {
          const data = await res.json();
          if (!cancelled) setNotifications(data);
        }
      } catch { /* Keep the last known count during a network interruption. */ }
      finally {
        pending = false;
        if (refreshAgain && !cancelled) { refreshAgain = false; void refresh(); }
      }
    };
    void refresh();
    const timer = setInterval(() => { void refresh(); }, 60000);
    const onChange = () => { void refresh(); };
    window.addEventListener("admin-notifications-changed", onChange);
    document.addEventListener("visibilitychange", onChange);
    return () => {
      cancelled = true;
      clearInterval(timer);
      window.removeEventListener("admin-notifications-changed", onChange);
      document.removeEventListener("visibilitychange", onChange);
    };
  }, []);

  async function handleLogout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.push("/management/login");
    router.refresh();
  }

  const sidebarContent = (
    <>
      <div className="flex h-16 items-center justify-between gap-2.5 border-b border-[#E4E4E7] px-6">
        <div className="flex items-center gap-2.5">
          <Image src="/styleeland-logo.png" alt="Stylee Land" width={2172} height={724} className="h-8 w-auto" />
          <span className="text-[10px] font-bold uppercase tracking-[.2em] text-[#71717A]">Admin</span>
        </div>
        <button
          onClick={() => setNavOpen(false)}
          aria-label="Close menu"
          className="border-none bg-none text-2xl leading-none text-[#71717A] lg:hidden"
        >
          ×
        </button>
      </div>
      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-4">
        {navItems.map((item) => {
          const active = item.href === "/management" ? pathname === item.href : pathname.startsWith(item.href);
          const unread = item.href === "/management/orders" ? notifications.orders : item.href === "/management/failed-orders" ? notifications.failedOrders : 0;
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              data-admin-tone={sectionTones[item.href]}
              onClick={() => {
                setNavOpen(false);
                if (item.href === "/management/orders" && active) window.dispatchEvent(new Event("admin-orders-refresh"));
              }}
              className="admin-nav-link flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm font-medium transition-colors"
            >
              <span className="admin-nav-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={item.icon} />
              </svg>
              </span>
              <span>{item.label}</span>
              {unread > 0 && <span aria-label={`${unread} new ${item.label.toLowerCase()}`} className="ml-auto shrink-0 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-white">({unread})</span>}
            </Link>
          );
        })}
      </nav>
      <div className="flex flex-col gap-1 border-t border-[#E4E4E7] p-4">
        <Link href="/" className="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B]">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 18l-6-6 6-6" />
          </svg>
          Back to store
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-left text-sm font-medium text-[#71717A] transition-colors hover:bg-[#F4F4F5] hover:text-[#18181B]"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-1 M3 12h12 M11 8l4 4-4 4" />
          </svg>
          Log out
        </button>
      </div>
    </>
  );

  return (
    <ToastProvider>
      <div className="admin-theme min-h-screen text-[#18181B] lg:flex" data-admin-tone={sectionTones[`/management/${pathname.split("/")[2]}`] ?? "blue"}>
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E4E4E7] bg-white px-4 lg:hidden">
          <button
            onClick={() => setNavOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center border-none bg-none text-[#52525B]"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <Image src="/styleeland-logo.png" alt="Stylee Land" width={2172} height={724} className="h-6 w-auto" />
          <div className="w-9" />
        </header>

        {navOpen && (
          <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setNavOpen(false)}>
            <aside
              onClick={(e) => e.stopPropagation()}
              className="animate-vs-rise-nav flex h-full w-72 max-w-[85vw] flex-col border-r border-[#E4E4E7] bg-white"
            >
              {sidebarContent}
            </aside>
          </div>
        )}

        <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-[#E4E4E7] bg-white lg:flex">
          {sidebarContent}
        </aside>

        <main className="flex-1 lg:ml-64">{children}</main>
      </div>
    </ToastProvider>
  );
}
