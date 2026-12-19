import Image from "next/image";
import Link from "next/link";

/** Short "since 2018" story on a light panel. */
export function BrandStory() {
  return (
    <section className="mx-auto max-w-[1400px] px-3 pt-14 sm:px-5 sm:pt-20">
      <div data-reveal className="grid items-center gap-7 rounded-md bg-paper px-6 py-10 sm:px-12 sm:py-14 md:grid-cols-[auto_1fr] md:gap-12">
        <Image src="/styleeland-badge.webp" alt="Stylee Land BD, established 2018" width={400} height={400} className="h-auto w-32 sm:w-44" />
        <div>
          <h2 className="m-0 font-display text-ink" style={{ fontSize: "clamp(32px,3.6vw,48px)", lineHeight: 1 }}>
            Hung with care since 2018
          </h2>
          <p className="m-0 mt-4 max-w-[65ch] text-[15px] leading-relaxed text-muted">
            Stylee Land started with a simple idea: every piece on our rail should be something we&apos;d happily wear ourselves.
            From our home in Gazipur we ship to every corner of Bangladesh, and you only pay when the parcel is in your hands.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link prefetch={false} href="/about" className="rounded bg-ink px-6 py-3 text-[14px] font-bold text-white hover:bg-ink-soft">About us</Link>
            <Link prefetch={false} href="/track-order" className="rounded border border-ink px-6 py-3 text-[14px] font-bold text-ink hover:bg-ink hover:text-white">Track an order</Link>
          </div>
        </div>
      </div>
    </section>
  );
}
