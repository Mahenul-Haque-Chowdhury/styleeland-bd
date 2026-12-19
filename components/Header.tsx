"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "./CartProvider";
import { SearchPanel } from "./SearchPanel";
import { useAnimatedOpen } from "@/lib/useAnimatedOpen";
import { slugify } from "@/lib/products";

const noSubscribe = () => () => {};

const navItem =
  "relative flex h-full items-center whitespace-nowrap px-2.5 text-[13px] font-bold uppercase tracking-[.04em] text-ink after:absolute after:inset-x-2.5 after:bottom-0 after:h-[3px] after:origin-left after:scale-x-0 after:bg-ink after:transition-transform after:duration-200 hover:after:scale-x-100 focus-visible:outline-2 focus-visible:outline-ink min-[1200px]:px-3.5 min-[1200px]:after:inset-x-3.5";
const navOn = "after:scale-x-100";
const iconLink =
  "relative flex h-12 min-w-12 flex-col items-center justify-center gap-1 rounded px-2 text-[11px] font-semibold text-ink transition-colors hover:bg-paper focus-visible:outline-2 focus-visible:outline-ink";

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
}: {
  categories: { slot: string; name: string; image?: string | null; parent?: string | null }[];
}) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [nav, setNav] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { count: cartCount } = useCart();
  // The server always renders an empty cart. Match it while hydrating, then
  // show the stored count, otherwise the badge stays at 0 after a reload.
  const hydrated = useSyncExternalStore(noSubscribe, () => true, () => false);
  const count = hydrated ? cartCount : 0;

  const navPanel = useAnimatedOpen(nav, 260);
  const pathname = usePathname();
  // Top-level categories become header items; their children fill each dropdown.
  const groups = categories
    .filter((c) => !c.parent)
    .map((g) => ({ ...g, children: categories.filter((c) => c.parent === g.name) }));
  const shortName = (n: string) => n.replace(/\s*accessories$/i, "").replace("LifeStyle", "Lifestyle");

  // Close the drawer when the route changes. The prev-pathname lives in state
  // so this stays a render-time reset (React's documented pattern) rather than
  // an effect that calls setState.
  const [navPath, setNavPath] = useState(pathname);
  if (navPath !== pathname) {
    setNavPath(pathname);
    if (nav) setNav(false);
  }

  // "/" opens search from anywhere (unless the user is typing in a field).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      setSearchOpen(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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
    <header className="sticky top-0 z-60 border-b border-hairline bg-white shadow-[0_2px_10px_rgba(22,24,29,.05)]">
      <div className="relative mx-auto flex h-16 w-full max-w-[1400px] items-center gap-3 px-3 sm:px-5 min-[901px]:h-[76px]">
        <button
          onClick={() => setNav((v) => !v)}
          className="vs-mob vs-pressable flex h-11 w-10 items-center justify-center rounded border-none bg-none p-0 text-ink"
          aria-label="Open menu"
          aria-expanded={nav}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M4 7h16M4 12h16M4 17h16" />
          </svg>
        </button>

        <Link href="/" prefetch={false} aria-label="Stylee Land BD, home" className="flex flex-none items-center gap-2.5">
          <Image src="/styleeland-badge.webp" alt="" width={400} height={400} className="h-11 w-11 min-[901px]:h-[52px] min-[901px]:w-[52px]" priority />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[23px] leading-none text-ink min-[901px]:text-[27px]">Stylee Land</span>
            <span className="mt-1 text-[9px] font-semibold uppercase tracking-[.26em] text-muted-2">BD · Est. 2018</span>
          </span>
        </Link>

        <nav aria-label="Main" className="vs-desk ml-3 flex h-full items-stretch min-[1200px]:ml-7" onMouseLeave={() => setOpenGroup(null)}>
          {groups.map((g) => (
            <div key={g.slot} className="relative flex items-stretch" onMouseEnter={() => setOpenGroup(g.slot)}>
              <Link
                href={`/shop/${slugify(g.name)}`}
                prefetch={false}
                aria-expanded={g.children.length > 0 ? openGroup === g.slot : undefined}
                onFocus={() => setOpenGroup(g.slot)}
                className={`${navItem} ${openGroup === g.slot || pathname === `/shop/${slugify(g.name)}` ? navOn : ""}`}
              >
                {shortName(g.name).replace(/^Home & Lifestyle$/, "Home")}
              </Link>
              {openGroup === g.slot && g.children.length > 0 && (
                <div className="animate-vs-rise absolute left-0 top-full w-[380px] border border-hairline bg-white p-6 shadow-menu">
                  <div className="mb-3 border-b border-hairline pb-2.5 font-display text-[19px] text-ink">{shortName(g.name)}</div>
                  <div className="grid grid-cols-2 gap-x-6">
                    {g.children.map((c) => (
                      <Link
                        key={c.slot}
                        href={`/shop/${slugify(c.name)}`}
                        prefetch={false}
                        onClick={() => setOpenGroup(null)}
                        className="py-1.5 text-[14px] text-muted hover:text-ink hover:underline hover:underline-offset-4"
                      >
                        {c.name.replace(/^Women's\s+/, "")}
                      </Link>
                    ))}
                  </div>
                  <Link
                    href={`/shop/${slugify(g.name)}`}
                    prefetch={false}
                    onClick={() => setOpenGroup(null)}
                    className="mt-4 inline-flex rounded bg-ink px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-ink-soft"
                  >
                    Shop all {shortName(g.name)}
                  </Link>
                </div>
              )}
            </div>
          ))}
          <Link
            href="/combo"
            prefetch={false}
            onMouseEnter={() => setOpenGroup(null)}
            aria-current={pathname === "/combo" ? "page" : undefined}
            className={`${navItem} !text-sale after:!bg-sale ${pathname === "/combo" ? navOn : ""}`}
          >
            Combo offers
          </Link>
          <Link href="/shop" prefetch={false} aria-current={pathname === "/shop" ? "page" : undefined} className={`${navItem} ${pathname === "/shop" ? navOn : ""}`}>
            Shop all
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Search"
          className="vs-desk ml-auto flex h-11 w-[150px] items-center gap-2.5 rounded bg-paper px-3.5 text-left text-muted-2 transition-colors hover:bg-placeholder focus-visible:outline-2 focus-visible:outline-ink min-[1200px]:w-[240px]"
        >
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="flex-none" aria-hidden>
            <circle cx="11" cy="11" r="7" />
            <path d="M16.5 16.5 21 21" />
          </svg>
          <span className="min-w-0 flex-1 truncate text-[13.5px]">Search products</span>
        </button>

        <div className="ml-auto flex flex-none items-center min-[901px]:ml-1">
          <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search" className={`vs-mob ${iconLink}`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
              <circle cx="11" cy="11" r="7" />
              <path d="M16.5 16.5 21 21" />
            </svg>
          </button>
          <Link href="/track-order" prefetch={false} className={`vs-desk ${iconLink}`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <path d="M2.5 16V7h11v9" />
              <path d="M13.5 10h4l3.5 3.5V16h-7.5" />
              <circle cx="6.5" cy="17.5" r="1.8" />
              <circle cx="17" cy="17.5" r="1.8" />
            </svg>
            Track
          </Link>
          <Link href="/cart" prefetch={false} className={iconLink} aria-label={`Bag, ${count} items`}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
              <path d="M4 7h16l-1.4 13H5.4L4 7Z" />
              <path d="M9 7V5.5a3 3 0 0 1 6 0V7" />
            </svg>
            <span className="vs-desk">Bag</span>
            <span
              key={count}
              className="vs-bump absolute right-1 top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-sale px-1 text-[10.5px] font-bold text-white"
            >
              {count}
            </span>
          </Link>
        </div>
      </div>

      {navPanel.mounted && createPortal(
        <div className="vs-mob fixed inset-0 z-[80]">
          <button
            aria-label="Close menu"
            onClick={() => setNav(false)}
            className={`vs-backdrop absolute inset-0 bg-ink/50 ${navPanel.closing ? "vs-closing" : ""}`}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            className={`vs-drawer absolute inset-y-0 left-0 flex w-[86%] max-w-[380px] flex-col bg-white ${navPanel.closing ? "vs-closing" : ""}`}
          >
            <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
              <span className="flex items-center gap-2.5">
                <Image src="/styleeland-badge.webp" alt="" width={400} height={400} className="h-11 w-11" />
                <span className="font-display is-brand text-[23px] leading-none text-ink">Stylee Land</span>
              </span>
              <button onClick={() => setNav(false)} aria-label="Close menu" className="vs-pressable -mr-2 flex h-11 w-11 items-center justify-center text-ink">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            </div>

            <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain">
              <nav aria-label="Categories">
                {groups.map((g, gi) => {
                  const row = "flex w-full items-center justify-between px-5 py-4 text-[15px] font-bold uppercase tracking-[.03em] text-ink active:bg-paper";
                  const style = { "--drawer-i": gi } as React.CSSProperties;
                  if (g.children.length === 0)
                    return (
                      <Link key={g.slot} href={`/shop/${slugify(g.name)}`} prefetch={false} style={style} className={`vs-drawer-row border-b border-hairline ${row}`}>
                        {shortName(g.name)}
                      </Link>
                    );
                  // The lead department opens by default.
                  return (
                    <details key={g.slot} open={gi === 0} className="vs-drawer-row group/d border-b border-hairline" style={style}>
                      <summary className={`cursor-pointer list-none [&::-webkit-details-marker]:hidden ${row}`}>
                        {shortName(g.name)}
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-none text-muted-2 transition-transform group-open/d:rotate-180" aria-hidden>
                          <path d="M6 9l6 6 6-6" />
                        </svg>
                      </summary>
                      <div className="flex flex-col pb-3">
                        <Link href={`/shop/${slugify(g.name)}`} prefetch={false} className="px-8 py-2.5 text-[14.5px] font-bold text-ink">
                          All {shortName(g.name)}
                        </Link>
                        {g.children.map((c) => (
                          <Link key={c.slot} href={`/shop/${slugify(c.name)}`} prefetch={false} className="px-8 py-2.5 text-[14.5px] text-muted active:bg-paper">
                            {c.name.replace(/^Women's\s+/, "")}
                          </Link>
                        ))}
                      </div>
                    </details>
                  );
                })}
                <Link href="/combo" prefetch={false} className="block border-b border-hairline px-5 py-4 text-[15px] font-bold uppercase tracking-[.03em] text-sale active:bg-paper">
                  Combo offers
                </Link>
              </nav>
              <nav aria-label="More" className="flex flex-col py-3">
                {DRAWER_SECONDARY.map((l) => (
                  <Link key={l.href} href={l.href} prefetch={false} className="px-5 py-2.5 text-[14px] text-muted">
                    {l.label}
                  </Link>
                ))}
              </nav>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-hairline bg-paper px-5 py-4">
              <p className="m-0 text-[12.5px] text-muted">Cash on delivery, all over Bangladesh</p>
              <div className="flex gap-2">
                {SOCIAL_LINKS.filter((s) => s.href !== "#").map((s) => (
                  <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name} className="flex h-10 w-10 items-center justify-center rounded border border-hairline-2 bg-white text-ink">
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
