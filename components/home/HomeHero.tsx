import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/products";
import { priceToNumber, formatTk } from "@/lib/products";

// Photos that read best at hero size, in order. Any that are missing or
// inactive are replaced by the next women's product with a photo.
const PREFERRED = ["ladies-blazer-premium-look", "tank-top-multicolour-rack-edit", "bootcut-denim-pant"];

/** Light, photo-led hero: women's pieces straight from the catalogue. */
export function HomeHero({ products, priority }: { products: Product[]; priority: boolean }) {
  const withPhoto = products.filter((p) => p.image);
  const chosen = PREFERRED.map((s) => withPhoto.find((p) => p.slot === s)).filter((p): p is Product => Boolean(p));
  const picks = [...chosen, ...withPhoto.filter((p) => !chosen.includes(p))].slice(0, 3);

  return (
    <section className="h-full bg-paper">
      <div className="mx-auto grid max-w-[1400px] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="order-2 flex flex-col justify-center px-4 pb-20 pt-8 sm:px-5 sm:pt-12 lg:order-1 lg:py-16 lg:pr-12">
          <h1 className="m-0 font-display text-ink" style={{ fontSize: "clamp(46px,6.4vw,92px)", lineHeight: 0.92 }}>
            Style made
            <br />
            for her
          </h1>
          <p className="m-0 mt-4 max-w-[42ch] text-[15px] leading-relaxed text-muted sm:text-[16px]">
            Tops, denim, formals and sleepwear for every day. Check your parcel, then pay cash at your door.
          </p>
          <p className="m-0 mt-1.5 text-[15px] text-muted">সারা বাংলাদেশে ক্যাশ অন ডেলিভারি</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link prefetch={false} href="/shop/women" className="vs-pressable rounded bg-ink px-7 py-4 text-[15px] font-bold text-white hover:bg-ink-soft">
              Shop women
            </Link>
            <Link prefetch={false} href="/shop" className="vs-pressable rounded border border-ink px-7 py-4 text-[15px] font-bold text-ink hover:bg-ink hover:text-white">
              Shop all
            </Link>
          </div>
        </div>

        {picks.length > 0 && (
          <div className="order-1 grid aspect-[3/2] grid-cols-3 grid-rows-2 gap-1.5 sm:gap-2 lg:order-2">
            {picks.map((p, i) => (
              <Link prefetch={false}
                key={p.slot}
                href={`/product/${p.slot}`}
                className={`group relative overflow-hidden bg-placeholder ${i === 0 ? "col-span-2 row-span-2" : ""} ${
                  i > 0 && picks.length === 2 ? "row-span-2" : ""
                }`}
              >
                <Image
                  src={p.image as string}
                  alt={p.name}
                  fill
                  priority={priority}
                  loading={priority ? undefined : "eager"}
                  sizes={i === 0 ? "(max-width: 1023px) 67vw, 540px" : "(max-width: 1023px) 33vw, 270px"}
                  className="object-cover object-top transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.03]"
                />
                <span className="absolute bottom-2 left-2 rounded-sm bg-white px-2 py-1 text-[12px] font-bold tabular-nums text-ink sm:bottom-3 sm:left-3 sm:px-3 sm:py-1.5 sm:text-[14px]">
                  {formatTk(priceToNumber(p.price))}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
