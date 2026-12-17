import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { findProductBySlot, getProductsByGroup, productHasFreeDelivery, productHasCountdown, getSiteSetting, priceToNumber } from "@/lib/products";
import { LandingGallery } from "@/components/LandingGallery";
import { LandingOrderForm } from "@/components/LandingOrderForm";
import { LandingVariantPicker } from "@/components/LandingVariantPicker";
import { FreeDeliveryBar } from "@/components/FreeDeliveryBar";

// Rendered on demand (ad traffic), then cached. Data is tag-invalidated on
// admin edits.
export const revalidate = 3600;

// Empty list = no build-time pages, but opts the route into ISR so each slot
// is rendered once and then served from cache. Without this, `revalidate` is
// ignored and every ad click ran a function (0% cached in Vercel usage).
export async function generateStaticParams() {
  return [];
}

const tk = (n: number) => "৳" + n.toLocaleString("en-US");

export async function generateMetadata({ params }: { params: Promise<{ slot: string }> }): Promise<Metadata> {
  const { slot } = await params;
  const product = await findProductBySlot(slot);
  if (!product) return {};
  const title = product.lpHeadline?.trim() || product.name;
  return {
    title,
    description: `${product.name}, ${tk(priceToNumber(product.price))}, ক্যাশ অন ডেলিভারি, সারা বাংলাদেশে।`,
    openGraph: { title, images: product.image ? [product.image] : undefined },
    robots: { index: false }, // ad landing page, keep out of search
  };
}

/** Parse the lpDetails textarea: one bullet per line, "Bold title | description". */
function parseDetails(raw: string): { title: string; body: string }[] {
  return raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((line) => {
      const [title, ...rest] = line.split("|");
      return { title: title.trim(), body: rest.join("|").trim() };
    });
}

export default async function LandingPage({ params }: { params: Promise<{ slot: string }> }) {
  const { slot } = await params;
  const product = await findProductBySlot(slot);
  if (!product || !product.active) notFound();

  // Colour/style variants: other active products in the same group. Only
  // render the picker when there's more than one.
  const variants = product.group ? await getProductsByGroup(product.group) : [];
  const showVariants = variants.length > 1;
  const freeDelivery = productHasFreeDelivery(product);
  const showCountdown = productHasCountdown(product);
  const whatsappNumber = (await getSiteSetting("whatsappNumber")) ?? "";

  const price = priceToNumber(product.price);
  const was = priceToNumber(product.was);
  const headline = product.lpHeadline?.trim() || product.name;
  const details = parseDetails(product.lpDetails ?? "");
  const gallery = product.images.length > 0 ? product.images : product.image ? [product.image] : [];

  const cta = (
    <a
      href="#order"
      className="group mx-auto flex w-full max-w-[560px] items-center justify-center gap-2.5 rounded-sm bg-accent p-4.5 text-lg font-bold uppercase tracking-[.12em] text-white shadow-[0_10px_30px_-12px_rgba(0,0,0,.45)] transition-all duration-300 hover:-translate-y-0.5 hover:bg-ink"
    >
      অর্ডার করতে চাই
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden className="transition-transform duration-300 group-hover:translate-x-1">
        <path d="M5 12h14M13 6l6 6-6 6" />
      </svg>
    </a>
  );

  return (
    <div className="site-root min-h-screen bg-paper pb-24">
      <header className="flex h-16 items-center justify-center border-b-2 border-accent bg-ink">
        <Link href="/" aria-label="Stylee Land">
          <Image src="/styleeland-logo.png" alt="Stylee Land" width={2172} height={724} className="h-7 w-auto" priority />
        </Link>
      </header>

      {showCountdown && <FreeDeliveryBar />}

      <div className="mx-auto max-w-[760px] px-4 pt-7">
        {/* Headline */}
        <p className="m-0 mb-3 flex items-center justify-center gap-3 text-[10.5px] font-bold uppercase tracking-[.3em] text-muted">
          <span className="h-px w-8 bg-ink/25" />
          Stylee Land Exclusive
          <span className="h-px w-8 bg-ink/25" />
        </p>
        <h1
          className="m-0 text-center font-display font-extrabold uppercase leading-[1.15] tracking-[.01em] text-ink"
          style={{ fontSize: "clamp(20px,4.6vw,30px)" }}
        >
          {headline}
        </h1>
        <div className="mt-4 flex items-baseline justify-center gap-3">
          <span className="font-display text-3xl font-extrabold text-ink">{tk(price)}</span>
          {was > price && (
            <>
              <span className="text-base font-semibold text-muted line-through decoration-accent decoration-2">{tk(was)}</span>
              <span className="bg-accent px-2 py-0.5 text-[11px] font-bold uppercase tracking-[.12em] text-white">
                {Math.round(((was - price) / was) * 100)}% ছাড়
              </span>
            </>
          )}
        </div>
        <ul className="m-0 mt-4 flex list-none flex-wrap items-center justify-center gap-x-5 gap-y-1.5 p-0 text-[12px] font-semibold text-muted">
          <li>✓ ক্যাশ অন ডেলিভারি</li>
          <li>✓ সারা বাংলাদেশে ডেলিভারি</li>
          <li>✓ সহজ রিটার্ন</li>
        </ul>

        <div className="mt-5">{cta}</div>

        {/* Product images: a single image renders static, 2+ become a
            swipeable slideshow (drag/swipe, dots, thumbnails). */}
        {gallery.length > 0 && <LandingGallery images={gallery} alt={product.name} />}

        {gallery.length > 1 && <div className="mt-5">{cta}</div>}

        {/* Measurements (uploaded image; the image itself carries the heading) */}
        {product.lpMeasurementImage?.trim() && (
          <div className="mt-9">
            <div className="relative w-full overflow-hidden border border-hairline bg-white">
              {/* height driven by the image's own aspect ratio */}
              <Image
                src={product.lpMeasurementImage}
                alt="সাইজ চার্ট"
                width={1200}
                height={900}
                className="h-auto w-full"
              />
            </div>
            <div className="mt-5">{cta}</div>
          </div>
        )}

        {/* Product details */}
        {details.length > 0 && (
          <div className="mt-9">
            <h2 className="m-0 mb-5 text-center font-display text-2xl font-extrabold uppercase tracking-[.04em]">Product Details</h2>
            <ul className="m-0 grid list-none gap-px overflow-hidden border border-hairline bg-hairline p-0">
              {details.map((d, i) => (
                <li key={i} className="flex gap-3.5 bg-white px-5 py-4">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden className="mt-0.5 shrink-0 text-accent">
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                  <div>
                    <div className="text-sm font-bold text-ink">{d.title}</div>
                    {d.body && <p className="m-0 mt-1 text-[13px] leading-relaxed text-muted">{d.body}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Fallback: standard rich-text description if no lpDetails */}
        {details.length === 0 && product.description?.trim() && (
          <div
            className="mt-9 whitespace-pre-line text-[14px] leading-relaxed text-ink [&_b]:font-bold [&_i]:italic [&_strong]:font-bold"
            dangerouslySetInnerHTML={{ __html: product.description }}
          />
        )}

        {/* Variant picker */}
        {showVariants && <LandingVariantPicker current={product} variants={variants} />}

        {/* Order form */}
        <div className="mt-10">
          <LandingOrderForm product={product} freeDelivery={freeDelivery} whatsappNumber={whatsappNumber} />
        </div>
      </div>

      <footer className="mt-12 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 border-t border-hairline px-4 py-6 text-center text-[11px] text-muted-2">
        <span>© {new Date().getFullYear()} Stylee Land</span>
        <span className="text-muted-2/40">·</span>
        <a href="/terms" className="hover:text-ink">শর্তাবলী</a>
        <a href="/privacy" className="hover:text-ink">প্রাইভেসি</a>
        <a href="/returns" className="hover:text-ink">রিটার্ন</a>
      </footer>

      {/* Sticky mobile CTA */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-white/90 p-3 backdrop-blur-md sm:hidden">
        <a
          href="#order"
          className="flex items-center justify-center rounded-sm bg-accent p-3.5 text-xs shadow-[0_8px_24px_-10px_rgba(0,0,0,.4)] font-bold uppercase tracking-[.14em] text-white"
        >
          অর্ডার করুন {tk(price)}
        </a>
      </div>
    </div>
  );
}
