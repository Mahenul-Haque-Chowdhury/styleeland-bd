import Link from "next/link";
import type { ReactNode } from "react";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/lib/products";

/** Centered heading, product grid, and a closing tile that fills the last row. */
export function ProductSection({
  title,
  sub,
  href,
  more,
  products,
  children,
}: {
  title: string;
  sub?: string;
  href: string;
  /** Text on the closing tile and the link under the heading. */
  more: string;
  products: Product[];
  children?: ReactNode;
}) {
  if (products.length === 0) return null;
  const left = (cols: number) => (cols - (products.length % cols)) % cols;
  const [c2, c3, c4, c5] = [2, 3, 4, 5].map(left);

  return (
    <section className="mx-auto max-w-[1400px] px-3 pt-12 sm:px-5 sm:pt-16">
      <div data-reveal className="mb-7 text-center">
        <h2 className="m-0 font-display text-ink" style={{ fontSize: "clamp(32px,3.6vw,48px)", lineHeight: 1 }}>
          {title}
        </h2>
        {sub && <p className="m-0 mx-auto mt-2.5 max-w-[52ch] text-[14.5px] text-muted">{sub}</p>}
        <Link href={href} prefetch={false} className="mt-3 inline-block border-b border-ink pb-0.5 text-[13.5px] font-bold text-ink hover:text-muted">
          {more}
        </Link>
      </div>
      {children}
      <div data-reveal-group className="product-grid grid grid-cols-2 sm:grid-cols-3">
        {products.map((p) => (
          <ProductCard key={p.slot} product={p} />
        ))}
        {c2 + c3 + c4 + c5 > 0 && (
          <Link
            href={href}
            prefetch={false}
            data-c2={c2}
            data-c3={c3}
            data-c4={c4}
            data-c5={c5}
            style={{ "--c2": c2 || 1, "--c3": c3 || 1, "--c4": c4 || 1, "--c5": c5 || 1 } as React.CSSProperties}
            className="grid-more group flex min-h-[160px] flex-col items-center justify-center gap-3 rounded-md bg-paper p-5 text-center text-ink hover:bg-placeholder"
          >
            <span className="font-display text-[24px] leading-none sm:text-[30px]">{more}</span>
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
              <path d="M4 12h16M14 6l6 6-6 6" />
            </svg>
          </Link>
        )}
      </div>
    </section>
  );
}
