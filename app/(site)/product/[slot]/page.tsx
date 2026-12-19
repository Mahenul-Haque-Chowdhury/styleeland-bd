import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { findProductBySlot, getRelatedProducts, getColorImages, getAllProducts, getSiteSetting, productHasCountdown, slugify, priceToNumber, formatTk } from "@/lib/products";
import { ColorPhotoProvider } from "@/components/ColorPhotoProvider";
import { ProductCarousel } from "@/components/ProductCarousel";
import { ProductCard } from "@/components/ProductCard";
import { ProductPageActions } from "@/components/ProductPageActions";
import { ProductDetails } from "@/components/ProductDetails";
import { SizeChartTable } from "@/components/SizeChartTable";
import { parseSizeChart } from "@/lib/sizeChart";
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

  const [related, whatsappNumber, colorImages] = await Promise.all([
    getRelatedProducts(product, 5),
    getSiteSetting("whatsappNumber"),
    getColorImages(product.id),
  ]);
  const sizeChart = parseSizeChart(product.sizeChart ?? "");
  const showCountdown = productHasCountdown(product);
  const price = formatTk(priceToNumber(product.price));
  const was = priceToNumber(product.was) > priceToNumber(product.price) ? formatTk(priceToNumber(product.was)) : null;

  const pct = product.off?.replace(/[^0-9]/g, "");
  const savedAmount = priceToNumber(product.was) - priceToNumber(product.price);
  const saved = Number.isFinite(savedAmount) && savedAmount > 0 ? formatTk(savedAmount) : null;

  return (
    <section className="mx-auto max-w-[1400px] px-4 pb-20 pt-6 sm:px-5 sm:pt-8">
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

      {/* Photos stay in view on the left; buying options and the size
          chart are in one card on the right. */}
      <ColorPhotoProvider colorImages={colorImages}>
      <div className="grid grid-cols-1 gap-x-7 gap-y-6 md:grid-cols-2">
        <div className="min-w-0">
          <ProductCarousel
            images={product.images.length > 0 ? product.images : product.image ? [product.image] : []}
            alt={product.name}
            offBadge={product.off}
          />
        </div>

        <div className="min-w-0 self-start rounded-md bg-white p-4 ring-1 ring-hairline-2 sm:p-6">
          <a href={`/shop/${slugify(product.cat)}`} className="text-[12px] font-semibold text-muted-2 hover:text-ink">
            {product.cat}
          </a>
          <h1 className="m-0 mt-1 text-[20px] font-bold leading-tight tracking-[-.01em] text-ink lg:text-[23px]">
            {product.name}
          </h1>

          <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <span className="text-[23px] font-extrabold leading-none tabular-nums text-ink">{price}</span>
            {was && <span className="text-[14px] text-muted-2 line-through tabular-nums">{was}</span>}
            {pct && (
              <span className="rounded-sm bg-sale-tint px-2 py-1 text-[12px] font-bold leading-none text-sale">
                {pct}% off{saved ? `, save ${saved}` : ""}
              </span>
            )}
          </div>

          <div className="mt-5">
            <ProductPageActions product={product} whatsappNumber={whatsappNumber ?? ""} />
          </div>

          <ul className="m-0 mt-5 grid list-none grid-cols-2 gap-x-4 gap-y-2 rounded-md bg-paper p-3.5 text-[12px] font-semibold text-ink ring-1 ring-card-line">
            {["Cash on delivery", "Ships in 12 hours", "Nationwide delivery", "Checked by hand"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden className="flex-none text-save">
                  <path d="m5 12 5 5 9-10" />
                </svg>
                {t}
              </li>
            ))}
          </ul>

          {sizeChart && (
            <div className="mt-5 border-t border-hairline pt-5">
              <h2 className="m-0 mb-3 text-[14px] font-bold text-ink">Size chart · সাইজ চার্ট</h2>
              <SizeChartTable chart={sizeChart} />
            </div>
          )}
        </div>
      </div>

      </ColorPhotoProvider>

      <div className="mt-7">
        <ProductDetails description={product.description ?? ""} />
      </div>

      {related.length > 0 && (
        <div className="mt-16">
          <div data-reveal className="mb-7">
            <h2 className="m-0 font-display text-ink" style={{ fontSize: "clamp(28px,3vw,40px)", lineHeight: 1 }}>
              You may also like
            </h2>
          </div>
          <div data-reveal-group className="product-grid grid grid-cols-2 sm:grid-cols-3">
            {related.map((p) => (
              <ProductCard key={p.slot} product={p} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
