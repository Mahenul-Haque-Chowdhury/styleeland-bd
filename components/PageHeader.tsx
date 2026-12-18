// components/PageHeader.tsx
import Link from "next/link";
import type { ReactNode } from "react";

/** Soft navy banner used at the top of shop/category/info pages. */
export function PageHeader({
  eyebrow,
  title,
  sub,
  children,
}: {
  eyebrow: string;
  title: string;
  sub?: string;
  children?: ReactNode;
}) {
  return (
    <div
      data-reveal
      className="relative mb-8 overflow-hidden rounded-[28px] bg-ink px-6 py-9 text-paper sm:px-10 sm:py-12"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/40 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-32 left-1/3 h-64 w-64 rounded-full bg-highlight/20 blur-3xl"
      />
      <div className="relative">
        <div className="mb-3 text-[11px] font-semibold uppercase tracking-[.22em] text-accent-tint">{eyebrow}</div>
        <h1 className="m-0 font-display text-paper" style={{ fontSize: "clamp(32px,4.4vw,56px)", lineHeight: 1.02 }}>
          {title}
        </h1>
        {sub && <p className="m-0 mt-3 max-w-xl text-[14.5px] leading-relaxed text-paper/70">{sub}</p>}
        {children && <div className="mt-6">{children}</div>}
      </div>
    </div>
  );
}

/** Pill row of category links. */
export function CategoryChips({
  items,
  active,
}: {
  items: { href: string; label: string }[];
  active?: string;
}) {
  return (
    <nav aria-label="Categories" className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
      {items.map((c) => {
        const on = c.href === active;
        return (
          <a
            key={c.href}
            href={c.href}
            aria-current={on ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-tint ${
              on ? "bg-paper text-ink" : "bg-paper/10 text-paper/85 ring-1 ring-paper/15 hover:bg-paper/20"
            }`}
          >
            {c.label}
          </a>
        );
      })}
    </nav>
  );
}
export function EmptyState({ text = "New arrivals are on the way. Check back soon." }: { text?: string }) {
  return (
    <div className="rounded-[24px] bg-white px-6 py-16 text-center ring-1 ring-card-line">
      <p className="m-0 font-display text-2xl text-ink">Nothing here yet</p>
      <p className="m-0 mt-2 text-sm text-muted">{text}</p>
      <Link prefetch={false} href="/" className="mt-6 inline-flex rounded-full bg-ink px-6 py-3 text-[13px] font-semibold text-paper hover:bg-accent">
        Back to home
      </Link>
    </div>
  );
}
