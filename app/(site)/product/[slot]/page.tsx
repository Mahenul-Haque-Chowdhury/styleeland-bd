import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findProductBySlot, getRelatedProducts, getAllProducts, getSiteSetting, productHasCountdown, slugify, priceToNumber, formatTk } from "@/lib/products";
import { ProductCarousel } from "@/components/ProductCarousel";
import { ProductCard } from "@/components/ProductCard";
import { ProductPageActions } from "@/components/ProductPageActions";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { FreeDeliveryBar } from "@/components/FreeDeliveryBar";

// Prerender every active product at build time; new products added later are
// rendered on first request and then cached. Data is tag-invalidated on
// admin edits, so the daily window is just a safety net.
export const revalidate = 86400;

export async function generateStaticParams() {
  const products = await getAllProducts();
  return products.map((p) => ({ slot: p.slot }));
}

export async function generateMetadata({ params }: { params: Promise<{ slot: string }> }): Promise<Metadata> {
  const { slot } = await params;
  const product = await findProductBySlot(slot);
  if (!product) return {};

  const title = product.name;
  const wasN = priceToNumber(product.was);
  const priceN = priceToNumber(product.price);
  const description = `${product.name}: ${formatTk(priceN)}${wasN > priceN ? ` (was ${formatTk(wasN)})` : ""}. Cash on delivery, nationwide in Bangladesh.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: product.image ? [product.image] : undefined,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: product.image ? [product.image] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ slot: string }> }) {
  const { slot } = await params;
  const product = await findProductBySlot(slot);
  if (!product || !product.active) notFound();

  const [related, whatsappNumber] = await Promise.all([
    getRelatedProducts(product, 4),
    getSiteSetting("whatsappNumber"),
  ]);
  const showCountdown = productHasCountdown(product);
  const price = formatTk(priceToNumber(product.price));
  const was = priceToNumber(product.was) > priceToNumber(product.price) ? formatTk(priceToNumber(product.was)) : null;

  const pct = product.off?.replace(/[^0-9]/g, "");
  const savedAmount = priceToNumber(product.was) - priceToNumber(product.price);
  const saved = Number.isFinite(savedAmount) && savedAmount > 0 ? formatTk(savedAmount) : null;

  return (
    <section className="mx-auto max-w-[1320px] px-4 pb-20 pt-6 sm:px-5 sm:pt-8">
      {showCountdown && (
        <div className="mb-5">
          <FreeDeliveryBar />
        </div>
      )}
      <Breadcrumbs
        items={[
          { label: "Shop", href: "/shop" },
          { label: product.cat, href: `/shop/${slugify(product.cat)}` },
          { label: product.name },
        ]}
      />

      <div className="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-[1fr_440px] lg:grid-cols-[1fr_480px]">
        <ProductCarousel
          images={product.images.length > 0 ? product.images : product.image ? [product.image] : []}
          alt={product.name}
          offBadge={product.off}
        />

        <div className="flex flex-col gap-6 md:sticky md:top-24 md:self-start">
          <div className="rounded-[26px] bg-white p-6 shadow-card ring-1 ring-card-line sm:p-7">
            <a
              href={`/shop/${slugify(product.cat)}`}
              className="inline-flex rounded-full bg-accent/10 px-3 py-1 text-[11.5px] font-semibold text-accent hover:bg-accent/15"
            >
              {product.cat}
            </a>
            <h1 className="m-0 mt-3 font-display text-ink" style={{ fontSize: "clamp(28px,3.4vw,40px)", lineHeight: 1.08 }}>
              {product.name}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-hairline pb-6">
              <span className="text-[30px] font-extrabold leading-none tracking-[-.01em] tabular-nums text-ink">{price}</span>
              {was && <span className="text-[16px] text-muted-2 line-through tabular-nums">{was}</span>}
              {pct && (
                <span className="rounded-full bg-ink px-3 py-1 text-[11.5px] font-semibold text-paper">
                  {pct}% off{saved ? ` · save ${saved}` : ""}
                </span>
              )}
            </div>

            <div className="pt-6">
              <ProductPageActions product={product} whatsappNumber={whatsappNumber ?? ""} />
            </div>
          </div>

          <ul className="m-0 grid list-none grid-cols-2 gap-2.5 p-0">
            {[
              ["Cash on delivery", "Pay when it arrives"],
              ["Ships in 12 hours", "Packed the same day"],
              ["Nationwide", "Every district in BD"],
              ["Checked by hand", "Every piece, every time"],
            ].map(([k, v]) => (
              <li key={k} className="flex items-start gap-2.5 rounded-[18px] bg-white p-3.5 ring-1 ring-card-line">
                <span aria-hidden className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="m5 12 5 5 9-10" /></svg>
                </span>
                <span>
                  <span className="block text-[13px] font-semibold text-ink">{k}</span>
                  <span className="block text-[12px] text-muted-2">{v}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {product.description?.trim() && (
        <div className="mt-14 grid gap-6 rounded-[28px] bg-white p-6 ring-1 ring-card-line sm:p-10 md:grid-cols-[260px_1fr]">
          <div data-reveal>
            <div className="eyebrow mb-2">Details</div>
            <h2 className="m-0 font-display text-[28px] leading-tight text-ink">About this piece</h2>
          </div>
          <div
            data-reveal
            className="max-w-180 whitespace-pre-line text-[15px] leading-relaxed text-muted [&_b]:font-bold [&_b]:text-ink [&_em]:italic [&_i]:italic [&_strong]:font-bold [&_strong]:text-ink"
            dangerouslySetInnerHTML={{ __html: product.description }}
          />
        </div>
      )}

      {related.length > 0 && (
        <div className="mt-16">
          <div data-reveal className="mb-7">
            <div className="eyebrow mb-2">Pairs well with</div>
            <h2 className="m-0 font-display text-ink" style={{ fontSize: "clamp(28px,3vw,40px)", lineHeight: 1 }}>
              You may also like
            </h2>
          </div>
          <div data-reveal-group className="product-grid grid grid-cols-2 sm:grid-cols-4">
            {related.map((p) => (
              <ProductCard key={p.slot} product={p} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
