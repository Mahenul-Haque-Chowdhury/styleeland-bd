// components/PageHeader.tsx
import Link from "next/link";
import type { ReactNode } from "react";

/** Light heading band used at the top of shop/category/info pages. */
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
    <div data-reveal className="mb-7 rounded-md bg-paper px-4 py-8 text-center sm:px-8 sm:py-10">
      <div className="mb-2 text-[13px] font-semibold text-muted-2">{eyebrow}</div>
      <h1 className="m-0 font-display text-ink" style={{ fontSize: "clamp(36px,4.4vw,56px)", lineHeight: 1 }}>
        {title}
      </h1>
      {sub && <p className="m-0 mx-auto mt-3 max-w-xl text-[14.5px] leading-relaxed text-muted">{sub}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}

/** Row of category links. */
export function CategoryChips({
  items,
  active,
}: {
  items: { href: string; label: string }[];
  active?: string;
}) {
  return (
    <nav aria-label="Categories" className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
      {items.map((c) => {
        const on = c.href === active;
        return (
          <a
            key={c.href}
            href={c.href}
            aria-current={on ? "page" : undefined}
            className={`shrink-0 whitespace-nowrap rounded px-4 py-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
              on ? "bg-ink text-white" : "bg-white text-ink ring-1 ring-hairline-2 hover:ring-ink"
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
    <div className="rounded-md bg-white px-6 py-16 text-center ring-1 ring-card-line">
      <p className="m-0 font-display text-2xl text-ink">Nothing here yet</p>
      <p className="m-0 mt-2 text-sm text-muted">{text}</p>
      <Link prefetch={false} href="/" className="mt-6 inline-flex rounded bg-ink px-6 py-3 text-[13px] font-semibold text-paper hover:bg-ink-soft">
        Back to home
      </Link>
    </div>
  );
}
