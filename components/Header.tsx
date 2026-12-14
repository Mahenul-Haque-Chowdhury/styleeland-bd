"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ImagePlaceholder } from "./ImagePlaceholder";
import { useCart } from "./CartProvider";
import { SearchPanel } from "./SearchPanel";
import { useAnimatedOpen } from "@/lib/useAnimatedOpen";

function slugify(name: string) {
  return name.toLowerCase().replace(/\s+/g, "-");
}

const DRAWER_SECONDARY = [
  { label: "Track Order", href: "/track-order" },
  { label: "About Us", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "FAQ", href: "/faq" },
];

const SOCIAL_LINKS = [
  {
    name: "Facebook",
    href: "https://www.facebook.com/styleeLandbd",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M13.5 21v-7.9h2.65l.4-3.08H13.5V8.06c0-.89.25-1.5 1.52-1.5h1.63V3.8A21.8 21.8 0 0 0 14.4 3.7c-2.2 0-3.71 1.34-3.71 3.8v2.52H8.03v3.08h2.66V21h2.81Z" />
      </svg>
    ),
  },
  {
    name: "Instagram",
    href: "#",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} className="h-4 w-4">
        <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
      </svg>
    ),
  },
  {
    name: "TikTok",
    href: "#",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M16.5 3c.35 2.1 1.7 3.55 3.9 3.7v2.7c-1.36.06-2.6-.36-3.85-1.18v6.35c0 3.06-2.24 5.43-5.4 5.43-3.1 0-5.5-2.35-5.5-5.32 0-3.05 2.5-5.4 5.6-5.4.32 0 .63.03.93.08v2.8a2.9 2.9 0 0 0-.93-.16c-1.5 0-2.7 1.16-2.7 2.68 0 1.5 1.2 2.63 2.7 2.63 1.55 0 2.77-1.2 2.77-2.9V3h2.48Z" />
      </svg>
    ),
  },
  {
    name: "YouTube",
    href: "#",
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4">
        <path d="M21.6 7.7a2.8 2.8 0 0 0-1.97-2C18 5.2 12 5.2 12 5.2s-6 0-7.63.5a2.8 2.8 0 0 0-1.97 2C2 9.3 2 12 2 12s0 2.7.4 4.3a2.8 2.8 0 0 0 1.97 2c1.63.5 7.63.5 7.63.5s6 0 7.63-.5a2.8 2.8 0 0 0 1.97-2c.4-1.6.4-4.3.4-4.3s0-2.7-.4-4.3ZM10 15.2V8.8L15.5 12 10 15.2Z" />
      </svg>
    ),
  },
];

export function Header({
  categories,
  menuFeatureImage,
}: {
  categories: { slot: string; name: string }[];
  menuFeatureImage?: string | null;
}) {
  const [mega, setMega] = useState(false);
  const [nav, setNav] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { count } = useCart();

  const navPanel = useAnimatedOpen(nav, 260);
  const pathname = usePathname();
  const half = Math.ceil(categories.length / 2);
  const colA = categories.slice(0, half);
  const colB = categories.slice(half);

  // Close the drawer when the route changes. The prev-pathname lives in state
  // so this stays a render-time reset (React's documented pattern) rather than
  // an effect that calls setState.
  const [navPath, setNavPath] = useState(pathname);
  if (navPath !== pathname) {
    setNavPath(pathname);
    if (nav) setNav(false);
  }

  // While the drawer is open: lock body scroll and close on Escape.
  useEffect(() => {
    if (!nav) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setNav(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [nav]);

  return (
    <header className="sticky top-0 z-60 border-b border-white/10 bg-ink backdrop-blur-md">
      <div className="relative mx-auto flex h-16 w-full max-w-[1600px] items-center gap-5 px-5">
        <button
          onClick={() => setNav((v) => !v)}
          className="vs-mob vs-pressable flex w-6 flex-col gap-1 border-none bg-none p-0"
          aria-label="Toggle menu"
        >
          <span className="block h-0.5 bg-paper transition-transform duration-200" style={{ transform: nav ? "translateY(5px) rotate(45deg)" : "none" }} />
          <span className="block h-0.5 bg-paper transition-opacity duration-150" style={{ opacity: nav ? 0 : 1 }} />
          <span className="block h-0.5 w-4 bg-paper transition-transform duration-200" style={{ transform: nav ? "translateY(-5px) rotate(-45deg) scaleX(1.5)" : "none" }} />
        </button>

        <Link href="/" prefetch={false} className="flex flex-none items-center">
          <Image
            src="/styleeland-logo.png"
            alt="Stylee Land"
            width={2172}
            height={724}
            className="h-16 w-auto"
            priority
          />
        </Link>

        <nav className="vs-desk ml-7 flex items-center gap-6.5">
          <div
            onMouseEnter={() => setMega(true)}
            onMouseLeave={() => setMega(false)}
            className="relative flex h-17 items-center"
          >
            <span className="vs-underline flex cursor-pointer items-center gap-1.5 whitespace-nowrap text-[12.5px] font-semibold uppercase leading-none tracking-[.14em] text-paper">
              Shop <span className="text-[9px] opacity-50">▼</span>
            </span>
            {mega && categories.length > 0 && (
              <div className="animate-vs-rise absolute left-[-24px] top-full grid w-[640px] grid-cols-[1fr_1fr_200px] gap-6.5 border border-hairline bg-white p-[26px_28px] shadow-menu">
                <div className="flex flex-col gap-3">
                  <div className="text-[10.5px] font-bold uppercase tracking-[.2em] text-muted-2">Categories</div>
                  {colA.map((c) => (
                    <Link key={c.slot} href={`/shop/${slugify(c.name)}`} prefetch={false} className="text-sm">
                      {c.name}
                    </Link>
                  ))}
                </div>
                <div className="flex flex-col gap-3">
                  <div className="text-[10.5px] font-bold uppercase tracking-[.2em] text-muted-2 min-[901px]:opacity-0">&nbsp;</div>
                  {colB.map((c) => (
                    <Link key={c.slot} href={`/shop/${slugify(c.name)}`} prefetch={false} className="text-sm">
                      {c.name}
                    </Link>
                  ))}
                  <Link href="/combo" prefetch={false} className="text-sm font-semibold text-accent">
                    Combo Offers
                  </Link>
                  <Link
                    href="/shop"
                    prefetch={false}
                    className="mt-2.5 whitespace-nowrap bg-ink p-[12px_14px] text-center text-[10.5px] font-bold uppercase tracking-[.18em] text-paper hover:bg-accent"
                  >
                    Shop all
                  </Link>
                </div>
                <Link href="/combo" prefetch={false} className="relative block overflow-hidden bg-ink">
                  {menuFeatureImage ? (
                    <Image src={menuFeatureImage} alt="" fill className="object-cover" />
                  ) : (
                    <ImagePlaceholder label="Menu feature image" />
                  )}
                  <span className="pointer-events-none absolute bottom-3.5 left-3.5 font-display text-[15px] font-extrabold uppercase tracking-[.12em] text-paper">
                    Winter &apos;26
                  </span>
                </Link>
              </div>
            )}
          </div>
          <Link href="/combo" prefetch={false} className="vs-underline flex h-17 items-center whitespace-nowrap text-[12.5px] font-semibold uppercase leading-none tracking-[.14em] text-paper">
            Combo
          </Link>
          <Link href="/track-order" prefetch={false} className="vs-underline flex h-17 items-center whitespace-nowrap text-[12.5px] font-semibold uppercase leading-none tracking-[.14em] text-paper">
            Track Order
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Search"
          className="vs-desk ml-auto flex h-9 w-[275px] items-center gap-2.5 rounded-full border border-white/15 bg-ink-soft px-4 text-left hover:border-white/40"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f7f5fa" strokeWidth="1.7" className="flex-none opacity-70">
            <circle cx="11" cy="11" r="7" />
            <path d="M16.5 16.5 21 21" />
          </svg>
          <span className="min-w-0 flex-1 truncate text-[13px] text-paper/50">Search for products</span>
        </button>

        <div className="ml-auto flex flex-none items-center gap-4.5 min-[901px]:ml-3.5">
          <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search" className="vs-mob border-none bg-none p-0">
            <svg className="cursor-pointer" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#f7f5fa" strokeWidth="1.7">
              <circle cx="11" cy="11" r="7" />
              <path d="M16.5 16.5 21 21" />
            </svg>
          </button>
          <svg className="vs-desk cursor-pointer" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#f7f5fa" strokeWidth="1.7">
            <circle cx="12" cy="8" r="4" />
            <path d="M4.5 20c1.6-3.6 4.2-5.4 7.5-5.4s5.9 1.8 7.5 5.4" />
          </svg>
          <Link href="/cart" prefetch={false} className="relative flex-none" aria-label="Cart">
            <span
              key={count}
              suppressHydrationWarning
              className="vs-bump absolute -right-2.5 -top-1.5 z-10 flex h-[17px] min-w-[17px] items-center justify-center rounded-[9px] bg-accent px-1 text-[10.5px] font-bold text-white"
            >
              {count}
            </span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f7f5fa" strokeWidth="1.7" className="block">
              <path d="M4 7h16l-1.4 13H5.4L4 7Z" />
              <path d="M9 7V5.5a3 3 0 0 1 6 0V7" />
            </svg>
          </Link>
        </div>
      </div>

      {navPanel.mounted && createPortal(
        <div className="vs-mob fixed inset-0 z-[80]">
          {/* Scrim */}
          <button
            aria-label="Close menu"
            onClick={() => setNav(false)}
            className={`vs-backdrop absolute inset-0 bg-ink/55 backdrop-blur-[2px] ${navPanel.closing ? "vs-closing" : ""}`}
          />

          {/* Drawer */}
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className={`vs-drawer absolute inset-y-0 left-0 flex w-[86%] max-w-[380px] flex-col bg-ink-soft ${navPanel.closing ? "vs-closing" : ""}`}
          >
            {/* Header row */}
            <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
              <Image src="/styleeland-logo.png" alt="Stylee Land" width={2172} height={724} className="h-11 w-auto" />
              <button
                onClick={() => setNav(false)}
                aria-label="Close menu"
                className="vs-pressable -mr-1 flex h-9 w-9 items-center justify-center text-paper"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            {/* Search trigger */}
            <div className="border-b border-white/10 p-4">
              <button
                onClick={() => {
                  setNav(false);
                  setSearchOpen(true);
                }}
                className="vs-pressable flex w-full items-center gap-2.5 rounded-full border border-white/15 bg-ink px-4 py-2.5 text-left"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f7f5fa" strokeWidth="1.7" className="flex-none opacity-70">
                  <circle cx="11" cy="11" r="7" />
                  <path d="M16.5 16.5 21 21" />
                </svg>
                <span className="text-[13px] text-paper/50">Search for products</span>
              </button>
            </div>

            {/* Scrollable body */}
            <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain">
              <div className="px-5 pb-2 pt-5 text-[10.5px] font-bold uppercase tracking-[.2em] text-paper/40">
                Shop by category
              </div>
              <nav>
                {categories.map((c, i) => (
                  <Link
                    key={c.slot}
                    href={`/shop/${slugify(c.name)}`}
                    prefetch={false}
                    style={{ "--drawer-i": i } as React.CSSProperties}
                    className="vs-drawer-row group flex items-center justify-between border-b border-white/8 px-5 py-3.5 text-[15px] font-semibold text-paper transition-colors active:bg-white/5"
                  >
                    <span className="flex items-baseline gap-2.5">
                      <span className="font-display text-[11px] text-accent">{String(i + 1).padStart(2, "0")}</span>
                      {c.name}
                    </span>
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      className="flex-none text-paper/35 transition-transform group-active:translate-x-0.5"
                    >
                      <path d="M9 6l6 6-6 6" />
                    </svg>
                  </Link>
                ))}
                <Link
                  href="/combo"
                  prefetch={false}
                  style={{ "--drawer-i": categories.length } as React.CSSProperties}
                  className="vs-drawer-row flex items-center justify-between border-b border-white/8 px-5 py-3.5 text-[15px] font-semibold text-accent active:bg-white/5"
                >
                  Combo Offers
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-none opacity-60">
                    <path d="M9 6l6 6-6 6" />
                  </svg>
                </Link>
              </nav>

              <div className="px-5 pb-2 pt-6 text-[10.5px] font-bold uppercase tracking-[.2em] text-paper/40">More</div>
              <nav className="flex flex-col">
                {DRAWER_SECONDARY.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    prefetch={false}
                    className="px-5 py-2.5 text-[13.5px] text-paper/70 transition-colors active:text-paper"
                  >
                    {l.label}
                  </Link>
                ))}
              </nav>
            </div>

            {/* Footer */}
            <div className="border-t border-white/10 px-5 py-4">
              <p className="m-0 text-[12px] text-paper/55">Cash on delivery · Nationwide, Bangladesh</p>
              <div className="mt-3 flex gap-2.5">
                {SOCIAL_LINKS.map((s) => (
                  <a
                    key={s.name}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={s.name}
                    className="flex h-9 w-9 items-center justify-center border border-paper/20 text-paper/70 transition-colors hover:border-paper/50 hover:text-paper"
                  >
                    {s.icon}
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      <SearchPanel open={searchOpen} onClose={() => setSearchOpen(false)} />
    </header>
  );
}
