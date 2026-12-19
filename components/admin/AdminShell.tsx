"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ToastProvider } from "@/components/admin/Toast";
import { ADMIN_SECTIONS, allowed, requirementFor, type Viewer } from "@/lib/adminAccess";


const navSections: { title: string; bn: string; hrefs: string[] }[] = [
  { title: "Overview", bn: "সারসংক্ষেপ", hrefs: ["/management", "/management/analytics"] },
  { title: "Sales", bn: "বিক্রি", hrefs: ["/management/orders", "/management/courier", "/management/failed-orders", "/management/customers"] },
  { title: "Catalog", bn: "পণ্য", hrefs: ["/management/products", "/management/categories", "/management/groups"] },
  { title: "Store", bn: "স্টোর", hrefs: ["/management/frontend", "/management/admins"] },
];

const navItems = [
  { href: "/management", label: "Dashboard", bn: "ড্যাশবোর্ড", icon: "M4 13h6V4H4v9Zm0 7h6v-5H4v5Zm10 0h6V11h-6v9Zm0-16v5h6V4h-6Z" },
  { href: "/management/analytics", label: "Analytics", bn: "অ্যানালিটিক্স", icon: "M4 20V10 M10 20V4 M16 20v-7 M22 20H2" },
  { href: "/management/orders", label: "Orders", bn: "অর্ডার", icon: "M4 7h16l-1.4 13H5.4L4 7Z M9 7V5.5a3 3 0 0 1 6 0V7" },
  { href: "/management/courier", label: "Courier", bn: "কুরিয়ার", icon: "M2.5 16V7h11v9 M13.5 10h4l3.5 3.5V16h-7.5 M6.5 19.3a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z M17 19.3a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6Z" },
  { href: "/management/failed-orders", label: "Failed Order Tracking", bn: "অসম্পূর্ণ অর্ডার", icon: "M12 8v5 M12 17h.01 M10 3 2 19h20L14 3h-4Z" },
  { href: "/management/products", label: "Products", bn: "প্রোডাক্ট", icon: "M4 7l8-4 8 4v10l-8 4-8-4V7Z M4 7l8 4 8-4 M12 11v10" },
  { href: "/management/categories", label: "Categories", bn: "ক্যাটাগরি", icon: "M4 6h7V4H4v2Zm9 0h7V4h-7v2ZM4 13h7v-2H4v2Zm9 0h7v-2h-7v2ZM4 20h7v-2H4v2Zm9 0h7v-2h-7v2Z" },
  { href: "/management/groups", label: "Groups", bn: "গ্রুপ", icon: "M7 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20c.6-3.2 2.6-5 6-5M15 20c.6-3.2 2.6-5 6-5" },
  { href: "/management/frontend", label: "Frontend", bn: "ওয়েবসাইট সেটিং", icon: "M4 5h16v11H4V5Zm0 14h16 M8 9l2.5 3L14 8l4 6" },
  { href: "/management/customers", label: "Customers", bn: "কাস্টমার", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z M4 20c1.6-3.6 4.2-5.4 8-5.4s6.4 1.8 8 5.4" },
  { href: "/management/admins", label: "Admins", bn: "অ্যাডমিন", icon: "M12 3 5 6v5c0 4.6 2.9 8.2 7 10 4.1-1.8 7-5.4 7-10V6l-7-3Z M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z M8.8 16c.7-1.5 1.8-2.2 3.2-2.2s2.5.7 3.2 2.2" },
];

export function AdminShell({ viewer, children }: { viewer: Viewer; children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const visibleItems = navItems.filter((i) => allowed(viewer, requirementFor(i.href)));
  const section = ADMIN_SECTIONS.find((s) => s.key === (pathname.split("/")[2] ?? "dashboard"));
  const viewOnly = !!section?.canManage && !allowed(viewer, { anyOf: [section.key], level: "manage" });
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
        // Signed out, or a manager whose access was changed or switched off.
        if (res.status === 401 && !cancelled) router.replace("/management/login");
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
  }, [router]);

  async function handleLogout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    router.push("/management/login");
    router.refresh();
  }

  const activeItem =
    navItems.find((i) => i.href !== "/management" && pathname.startsWith(i.href)) ??
    navItems.find((i) => i.href === pathname) ??
    navItems[0];

  const renderLink = (item: (typeof navItems)[number]) => {
    const active = item.href === "/management" ? pathname === item.href : pathname.startsWith(item.href);
    const unread = item.href === "/management/orders" ? notifications.orders : item.href === "/management/failed-orders" ? notifications.failedOrders : 0;
    return (
      <Link prefetch={false}
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        onClick={() => {
          setNavOpen(false);
          if (item.href === "/management/orders" && active) window.dispatchEvent(new Event("admin-orders-refresh"));
        }}
        className="admin-nav-link flex items-center gap-3 rounded-xl px-2 py-1.5 text-[13.5px] font-medium transition-colors"
      >
        <span className="admin-nav-icon">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d={item.icon} />
          </svg>
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block truncate">{item.label}</span>
          <span className="bn block truncate text-[11.5px] font-normal opacity-60">{item.bn}</span>
        </span>
        {unread > 0 && (
          <span aria-label={`${unread} new ${item.label.toLowerCase()}`} className="ml-auto shrink-0 rounded-full bg-[#7fb0f5] px-2 py-0.5 text-[11px] font-bold text-[#0c2747]">
            {unread}
          </span>
        )}
      </Link>
    );
  };

  const sidebarContent = (
    <>
      <div className="flex items-center justify-between gap-3 px-5 pb-5 pt-6">
        <Link prefetch={false} href="/management" className="flex items-center gap-3" onClick={() => setNavOpen(false)}>
          <Image src="/styleeland-badge.webp" alt="Stylee Land BD" width={400} height={400} className="h-11 w-11" />
          <span className="leading-tight">
            <span className="block font-display text-[17px] text-white">Stylee Land</span>
            <span className="block text-[11px] font-medium tracking-[.08em] text-[#8fa3c2]">Store admin · <span className="bn tracking-normal">অ্যাডমিন</span></span>
          </span>
        </Link>
        <button
          onClick={() => setNavOpen(false)}
          aria-label="Close menu"
          className="border-none bg-none text-2xl leading-none text-[#8fa3c2] lg:hidden"
        >
          ×
        </button>
      </div>
      <nav className="no-scrollbar flex flex-1 flex-col gap-5 overflow-y-auto px-4 pb-4">
        {navSections
          .map((sec) => ({ ...sec, items: sec.hrefs.flatMap((h) => visibleItems.filter((i) => i.href === h)) }))
          .filter((sec) => sec.items.length > 0)
          .map((sec) => (
          <div key={sec.title} className="flex flex-col gap-0.5">
            <div className="px-2 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[.18em] text-[#6f84a6]">{sec.title} <span className="bn ml-1 normal-case tracking-normal">· {sec.bn}</span></div>
            {sec.items.map(renderLink)}
          </div>
        ))}
      </nav>
      <div className="m-4 flex flex-col gap-1 rounded-2xl bg-white/5 p-2">
        {viewer.role === "manager" && (
          <div className="truncate px-3 py-2 text-[13px] text-[#c9d4e5]">Signed in as <b className="font-semibold">{viewer.name}</b></div>
        )}
        <Link prefetch={false} href="/" target="_blank" className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium text-[#c9d4e5] transition-colors hover:bg-white/8 hover:text-white">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 4h6v6 M20 4l-9 9 M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
          </svg>
          View store <span className="bn opacity-60">· স্টোর দেখুন</span>
        </Link>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[13px] font-medium text-[#c9d4e5] transition-colors hover:bg-white/8 hover:text-white"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 6V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6a2 2 0 0 1-2-2v-1 M3 12h12 M11 8l4 4-4 4" />
          </svg>
          Log out <span className="bn opacity-60">· লগ আউট</span>
        </button>
      </div>
    </>
  );

  return (
    <ToastProvider>
      <div className="admin-theme min-h-screen text-[#0c2747] lg:flex">
        <header className="admin-sidebar sticky top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden">
          <button
            onClick={() => setNavOpen(true)}
            aria-label="Open menu"
            className="flex h-9 w-9 items-center justify-center border-none bg-none text-white"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4 7h16M4 12h16M4 17h16" />
            </svg>
          </button>
          <span className="flex items-center gap-2"><Image src="/styleeland-badge.webp" alt="Stylee Land BD" width={400} height={400} className="h-8 w-8" /><span className="font-display text-[15px] text-white">{activeItem.label}</span></span>
          <div className="w-9" />
        </header>

        {navOpen && (
          <div className="fixed inset-0 z-40 bg-black/60 lg:hidden" onClick={() => setNavOpen(false)}>
            <aside
              onClick={(e) => e.stopPropagation()}
              className="admin-sidebar animate-vs-rise-nav flex h-full w-72 max-w-[85vw] flex-col"
            >
              {sidebarContent}
            </aside>
          </div>
        )}

        <aside className="admin-sidebar fixed inset-y-0 left-0 z-20 hidden w-64 flex-col lg:flex">
          {sidebarContent}
        </aside>

        <main className="flex-1 lg:ml-64">
          <div className="sticky top-0 z-10 hidden h-16 items-center justify-between border-b border-[#e3e8ef] bg-[#f3f5f9]/85 px-8 backdrop-blur-md lg:flex">
            <div className="flex items-center gap-2 text-[13px] text-[#6b7689]">
              <span>Stylee Land</span>
              <span className="text-[#c3cbd8]">/</span>
              <span className="font-semibold text-[#0c2747]">{activeItem.label} <span className="bn font-normal text-[#8b95a7]">· {activeItem.bn}</span></span>
            </div>
            <div className="flex items-center gap-3">
              <span suppressHydrationWarning className="text-[12.5px] text-[#6b7689]">
                {new Date().toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "Asia/Dhaka" })}
              </span>
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0c2747] text-[12px] font-bold text-white">SL</span>
            </div>
          </div>
          {viewOnly && (
            <p className="m-0 border-b border-amber-200 bg-amber-50 px-4 py-2.5 sm:px-8 text-[13px] font-medium text-amber-800">
              View only: you can look at this section, but changes will not be saved.
            </p>
          )}
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}
