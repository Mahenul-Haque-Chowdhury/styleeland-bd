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
import { slugify } from "@/lib/products";


const navItem =
  "flex h-10 items-center whitespace-nowrap rounded-full px-3.5 text-[14px] font-medium text-paper/85 transition-colors hover:bg-white/10 hover:text-paper focus-visible:outline-2 focus-visible:outline-accent-tint";
const navOn = "bg-white/10 text-paper";
const iconBtn =
  "flex h-10 w-10 items-center justify-center rounded-full transition-colors hover:bg-white/12 focus-visible:outline-2 focus-visible:outline-accent-tint";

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
  categories: { slot: string; name: string; image?: string | null; parent?: string | null }[];
  menuFeatureImage?: string | null;
}) {
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [nav, setNav] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const { count } = useCart();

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
    <header className="sticky top-0 z-60 border-b border-white/10 bg-ink/95 shadow-[0_8px_30px_-12px_rgba(6,22,44,.6)] backdrop-blur-md">
      <div className="relative mx-auto flex h-[72px] w-full max-w-[1600px] items-center gap-4 px-4 sm:px-5">
        <button
          onClick={() => setNav((v) => !v)}
          className="vs-mob vs-pressable flex w-6 flex-col gap-1 border-none bg-none p-0"
          aria-label="Toggle menu"
        >
          <span className="block h-0.5 bg-paper transition-transform duration-200" style={{ transform: nav ? "translateY(5px) rotate(45deg)" : "none" }} />
          <span className="block h-0.5 bg-paper transition-opacity duration-150" style={{ opacity: nav ? 0 : 1 }} />
          <span className="block h-0.5 w-4 bg-paper transition-transform duration-200" style={{ transform: nav ? "translateY(-5px) rotate(-45deg) scaleX(1.5)" : "none" }} />
        </button>

        <Link href="/" prefetch={false} aria-label="Stylee Land BD, home" className="group flex flex-none items-center gap-2.5">
          <Image
            src="/styleeland-badge.png"
            alt=""
            width={400}
            height={400}
            className="h-[48px] w-[48px] drop-shadow-[0_2px_6px_rgba(0,0,0,.35)] transition-transform duration-500 group-hover:rotate-[-8deg] sm:h-[52px] sm:w-[52px]"
            priority
          />
          <span className="flex flex-col leading-none">
            <span className="font-display text-[21px] tracking-[-.01em] text-paper sm:text-[23px]" style={{ fontVariationSettings: '"SOFT" 60, "opsz" 96' }}>
              Stylee Land
            </span>
            <span className="mt-1 text-[9.5px] font-semibold uppercase tracking-[.28em] text-accent-tint">BD · Est. 2018</span>
          </span>
        </Link>

        <nav className="vs-desk ml-4 flex items-center gap-0.5 min-[1200px]:ml-8" onMouseLeave={() => setOpenGroup(null)}>
          <Link href="/shop" prefetch={false} aria-current={pathname === "/shop" ? "page" : undefined} className={`${navItem} ${pathname === "/shop" ? navOn : ""}`}>
            <span>Shop all</span>
          </Link>
          {groups.map((g) => (
            <div key={g.slot} className="relative flex h-[72px] items-center" onMouseEnter={() => setOpenGroup(g.slot)}>
              <Link
                href={`/shop/${slugify(g.name)}`}
                prefetch={false}
                aria-expanded={openGroup === g.slot}
                onFocus={() => setOpenGroup(g.slot)}
                className={`${navItem} gap-1.5 leading-none ${openGroup === g.slot || pathname === `/shop/${slugify(g.name)}` ? navOn : ""}`}
              >
                <span>{shortName(g.name)}</span>
                {g.children.length > 0 && (
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={`opacity-60 transition-transform duration-200 ${openGroup === g.slot ? "rotate-180" : ""}`} aria-hidden>
                    <path d="M6 9l6 6 6-6" />
                  </svg>
                )}
              </Link>
              {openGroup === g.slot && g.children.length > 0 && (
                <div className="animate-vs-rise absolute left-0 top-full pt-2">
                  <div className="grid w-[560px] grid-cols-[1fr_190px] gap-6 rounded-[22px] bg-white p-6 shadow-menu ring-1 ring-hairline">
                    <div>
                      <div className="eyebrow mb-3">{shortName(g.name)}</div>
                      <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                        {g.children.map((c) => (
                          <Link
                            key={c.slot}
                            href={`/shop/${slugify(c.name)}`}
                            prefetch={false}
                            onClick={() => setOpenGroup(null)}
                            className="group/item flex items-center gap-2.5 rounded-xl p-1.5 text-[14px] text-ink transition-colors hover:bg-paper"
                          >
                            <span className="relative h-9 w-9 flex-none overflow-hidden rounded-full bg-placeholder">
                              {c.image && <Image src={c.image} alt="" fill sizes="36px" className="object-cover" />}
                            </span>
                            <span className="group-hover/item:text-accent">{c.name.replace(/^Women's\s+/, "")}</span>
                          </Link>
                        ))}
                      </div>
                      <Link
                        href={`/shop/${slugify(g.name)}`}
                        prefetch={false}
                        onClick={() => setOpenGroup(null)}
                        className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent"
                      >
                        Shop all {shortName(g.name)} →
                      </Link>
                    </div>
                    <Link
                      href={`/shop/${slugify(g.name)}`}
                      prefetch={false}
                      onClick={() => setOpenGroup(null)}
                      className="relative block min-h-[220px] overflow-hidden rounded-2xl bg-ink"
                    >
                      {(g.image || menuFeatureImage) ? (
                        <Image src={(g.image || menuFeatureImage)!} alt="" fill sizes="190px" className="object-cover object-[82%_50%]" />
                      ) : (
                        <ImagePlaceholder label={g.name} />
                      )}
                      <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
                      <span className="pointer-events-none absolute bottom-3.5 left-3.5 font-display text-[20px] text-paper">
                        {shortName(g.name)}
                      </span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
          ))}
          <Link href="/combo" prefetch={false} aria-current={pathname === "/combo" ? "page" : undefined} className={`${navItem} ${pathname === "/combo" ? navOn : ""}`}>
            <span>Combo</span>
            <span className="ml-1.5 rounded-full bg-accent px-1.5 py-px text-[9.5px] font-bold uppercase tracking-[.08em] text-white">Save</span>
          </Link>
        </nav>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label="Search"
          className="vs-desk ml-auto flex h-10 w-[200px] items-center gap-2.5 rounded-full bg-white/8 px-4 text-left ring-1 ring-white/12 transition-colors hover:bg-white/12 hover:ring-white/30 focus-visible:outline-2 focus-visible:outline-accent-tint min-[1300px]:w-[280px]"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f4f6f9" strokeWidth="1.7" className="flex-none opacity-70">
            <circle cx="11" cy="11" r="7" />
            <path d="M16.5 16.5 21 21" />
          </svg>
          <span className="min-w-0 flex-1 truncate text-[13px] text-paper/55">Search for products</span>
          <kbd className="hidden rounded-md bg-white/10 px-1.5 py-0.5 font-sans text-[10.5px] text-paper/50 min-[1300px]:inline">/</kbd>
        </button>

        <div className="ml-auto flex flex-none items-center gap-1.5 min-[901px]:ml-3">
          <button type="button" onClick={() => setSearchOpen(true)} aria-label="Search" className={`vs-mob ${iconBtn}`}>
            <svg className="cursor-pointer" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#f4f6f9" strokeWidth="1.7">
              <circle cx="11" cy="11" r="7" />
              <path d="M16.5 16.5 21 21" />
            </svg>
          </button>
          <Link href="/track-order" prefetch={false} className={`vs-desk gap-2 !w-auto px-3.5 text-[13px] font-medium text-paper ${iconBtn}`}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#f4f6f9" strokeWidth="1.7" aria-hidden>
              <path d="M2.5 16V7h11v9" />
              <path d="M13.5 10h4l3.5 3.5V16h-7.5" />
              <circle cx="6.5" cy="17.5" r="1.8" />
              <circle cx="17" cy="17.5" r="1.8" />
            </svg>
            <span className="hidden min-[1200px]:inline">Track order</span>
          </Link>
          <Link href="/cart" prefetch={false} className={`relative flex-none bg-white/8 ring-1 ring-white/12 ${iconBtn}`} aria-label={`Cart, ${count} items`}>
            <span
              key={count}
              suppressHydrationWarning
              className="vs-bump absolute -right-1 -top-1 z-10 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-accent px-1 text-[10.5px] font-bold text-white ring-2 ring-ink"
            >
              {count}
            </span>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f4f6f9" strokeWidth="1.7" className="block">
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
              <span className="flex items-center gap-2.5">
                <Image src="/styleeland-badge.png" alt="" width={400} height={400} className="h-12 w-12" />
                <span className="flex flex-col leading-none">
                  <span className="font-display text-[20px] text-paper">Stylee Land</span>
                  <span className="mt-1 text-[9.5px] font-semibold uppercase tracking-[.28em] text-accent-tint">BD · Est. 2018</span>
                </span>
              </span>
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
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#f4f6f9" strokeWidth="1.7" className="flex-none opacity-70">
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
                {groups.map((g, gi) => (
                  <details key={g.slot} className="vs-drawer-row group/d border-b border-white/8" style={{ "--drawer-i": gi } as React.CSSProperties}>
                    <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-[15px] font-semibold text-paper active:bg-white/5 [&::-webkit-details-marker]:hidden">
                      {shortName(g.name)}
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-none text-paper/45 transition-transform group-open/d:rotate-90">
                        <path d="M9 6l6 6-6 6" />
                      </svg>
                    </summary>
                    <div className="flex flex-col pb-2">
                      <Link href={`/shop/${slugify(g.name)}`} prefetch={false} className="px-8 py-2.5 text-[14px] font-semibold text-accent-tint">
                        All {shortName(g.name)}
                      </Link>
                      {g.children.map((c) => (
                        <Link key={c.slot} href={`/shop/${slugify(c.name)}`} prefetch={false} className="px-8 py-2.5 text-[14px] text-paper/80 active:bg-white/5">
                          {c.name.replace(/^Women's\s+/, "")}
                        </Link>
                      ))}
                    </div>
                  </details>
                ))}
                <Link
                  href="/combo"
                  prefetch={false}
                  style={{ "--drawer-i": groups.length } as React.CSSProperties}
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
                {SOCIAL_LINKS.filter((s) => s.href !== "#").map((s) => (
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
