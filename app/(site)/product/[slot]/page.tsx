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
  const description = `${product.name}: ${formatTk(priceToNumber(product.price))} (was ${formatTk(priceToNumber(product.was))}). Cash on delivery, nationwide in Bangladesh.`;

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
  const was = formatTk(priceToNumber(product.was));

  const pct = product.off?.replace(/[^0-9]/g, "");
  const savedAmount = priceToNumber(product.was) - priceToNumber(product.price);
  const saved = Number.isFinite(savedAmount) && savedAmount > 0 ? formatTk(savedAmount) : null;

  return (
    <section className="mx-auto max-w-[1240px] px-5 pb-20 pt-9">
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

      <div className="grid grid-cols-1 gap-x-12 gap-y-9 md:grid-cols-[1fr_460px] lg:grid-cols-[1fr_500px]">
        <ProductCarousel
          images={product.images.length > 0 ? product.images : product.image ? [product.image] : []}
          alt={product.name}
          offBadge={product.off}
        />

        <div className="flex flex-col gap-6">
          <div>
            <div className="mb-2.5 text-[11px] font-bold uppercase tracking-[.24em] text-accent">{product.cat}</div>
            <h1
              className="m-0 font-display font-extrabold uppercase leading-[1.03] tracking-[-.01em]"
              style={{ fontSize: "clamp(28px,3.8vw,42px)" }}
            >
              {product.name}
            </h1>
          </div>

          <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1.5 border-b border-hairline pb-6">
            <span className="font-display text-[34px] font-extrabold leading-none tracking-[.01em]">{price}</span>
            <span className="text-lg text-muted-2 line-through decoration-muted-2/50">{was}</span>
            {pct && (
              <span className="bg-accent/10 px-2 py-1 text-[11px] font-bold tracking-[.08em] text-accent">
                −{pct}%{saved ? ` · SAVE ${saved}` : ""}
              </span>
            )}
          </div>

          <ProductPageActions product={product} whatsappNumber={whatsappNumber ?? ""} />

          <dl className="mt-1 grid grid-cols-1 gap-px overflow-hidden border border-hairline bg-hairline text-[13px] sm:grid-cols-2">
            {[
              ["Fabric", "Premium, checked piece by piece"],
              ["Payment", "Cash on delivery, pay on arrival"],
              ["Dispatch", "Ships within 12 hours"],
              ["Delivery", "Nationwide, Bangladesh"],
            ].map(([k, v]) => (
              <div key={k} className="flex flex-col gap-1 bg-white p-3.5">
                <dt className="text-[10px] font-bold uppercase tracking-[.16em] text-muted-2">{k}</dt>
                <dd className="m-0 text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      {product.description?.trim() && (
        <div className="mt-16 border-t border-hairline pt-12">
          <div data-reveal className="mb-6 border-b-2 border-ink pb-3">
            <h2 className="m-0 font-display text-2xl font-extrabold uppercase tracking-[-.01em]">Product Description</h2>
          </div>
          <div
            data-reveal
            className="max-w-180 whitespace-pre-line text-[15px] leading-relaxed text-ink [&_b]:font-bold [&_em]:italic [&_i]:italic [&_strong]:font-bold"
            dangerouslySetInnerHTML={{ __html: product.description }}
          />
        </div>
      )}

      {related.length > 0 && (
        <div className="mt-16">
          <div data-reveal className="mb-6 border-b-2 border-ink pb-3">
            <h2 className="m-0 font-display text-2xl font-extrabold uppercase tracking-[-.01em]">You may also like</h2>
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
