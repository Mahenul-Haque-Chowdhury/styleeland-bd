// components/home/BrandStory.tsx
import Image from "next/image";
import Link from "next/link";

/** Navy "since 2018" brand band. */
export function BrandStory() {
  return (
    <section className="mx-auto max-w-[1600px] px-3 pt-16 sm:px-5 sm:pt-24">
      <div data-reveal className="relative grid items-center gap-10 overflow-hidden rounded-[32px] bg-ink px-6 py-12 text-paper sm:px-12 sm:py-16 lg:grid-cols-[auto_1fr_auto]">
        <div aria-hidden className="pointer-events-none absolute -right-32 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-accent/35 blur-3xl" />
        <div className="relative mx-auto w-40 sm:w-48 lg:mx-0">
          <Image src="/styleeland-badge.png" alt="Stylee Land BD, established 2018" width={400} height={400} className="h-auto w-full drop-shadow-2xl" />
        </div>
        <div className="relative text-center lg:text-left">
          <div className="mb-3 text-[11px] font-semibold uppercase tracking-[.22em] text-accent-tint">Our story · আমাদের গল্প</div>
          <h2 className="m-0 font-display text-paper" style={{ fontSize: "clamp(28px,3.4vw,48px)", lineHeight: 1.05 }}>
            Dressing Bangladesh since 2018.
          </h2>
          <p className="m-0 mx-auto mt-4 max-w-[560px] text-[15px] leading-relaxed text-paper/70 lg:mx-0">
            Every piece is checked by hand before it leaves us. We call every customer to confirm, ship within 12 hours,
            and you only pay once it&apos;s in your hands.
          </p>
        </div>
        <div className="relative flex justify-center gap-3 lg:flex-col">
          <Link href="/about" className="rounded-full bg-paper px-6 py-3 text-center text-[14px] font-semibold text-ink hover:bg-accent hover:text-paper">
            About us
          </Link>
          <Link href="/track-order" className="rounded-full px-6 py-3 text-center text-[14px] font-semibold text-paper ring-1 ring-paper/30 hover:bg-paper/10">
            Track an order
          </Link>
        </div>
      </div>
    </section>
  );
}
