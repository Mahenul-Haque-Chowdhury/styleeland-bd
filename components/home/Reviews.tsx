// components/home/Reviews.tsx
import { testimonials } from "@/lib/testimonials";

function Stars({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5 text-accent" aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <svg key={i} width="14" height="14" viewBox="0 0 24 24" fill={i < n ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.5" aria-hidden>
          <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z" />
        </svg>
      ))}
    </span>
  );
}

/** Customer reviews: masonry cards with a navy summary card first. */
export function Reviews() {
  if (testimonials.length === 0) return null;
  const avg = testimonials.reduce((s, t) => s + t.rating, 0) / testimonials.length;

  return (
    <section className="mx-auto max-w-[1600px] px-3 pt-16 sm:px-5 sm:pt-24">
      <div data-reveal className="mb-8 px-2 sm:px-0">
        <div className="eyebrow mb-2">Reviews · গ্রাহকদের মতামত</div>
        <h2 className="m-0 font-display text-ink" style={{ fontSize: "clamp(30px,3.6vw,52px)", lineHeight: 1 }}>
          Loved across Bangladesh
        </h2>
      </div>

      <div data-reveal-group className="columns-1 gap-3 sm:columns-2 sm:gap-4 lg:columns-4 [&>*]:mb-3 sm:[&>*]:mb-4">
        <div className="relative break-inside-avoid overflow-hidden rounded-[24px] bg-ink p-7 text-paper">
          <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent/50 blur-3xl" />
          <div className="relative">
            <div className="font-display text-[64px] leading-none">{avg.toFixed(1)}</div>
            <div className="mt-3 text-accent-tint">
              <Stars n={Math.round(avg)} />
            </div>
            <p className="m-0 mt-4 text-[14px] leading-relaxed text-paper/70">
              From real customers in Dhaka, Chattogram, Khulna, Noakhali and beyond. Every order is confirmed by phone, and
              you only pay once it&apos;s in your hands.
            </p>
          </div>
        </div>

        {testimonials.map((t) => (
          <figure key={t.name} className="m-0 break-inside-avoid rounded-[24px] bg-white p-6 ring-1 ring-card-line transition-shadow duration-300 hover:shadow-card-hover sm:p-7">
            <Stars n={t.rating} />
            <blockquote className="m-0 mt-4 text-[15.5px] leading-[1.7] text-ink">&ldquo;{t.quote}&rdquo;</blockquote>
            <figcaption className="mt-5 flex items-center gap-3 border-t border-hairline pt-4">
              <span aria-hidden className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-accent/10 text-[14px] font-bold text-accent">
                {t.name.replace(/^(mr|mrs|ms)\.?\s+/i, "").charAt(0).toUpperCase()}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold text-ink">{t.name}</span>
                <span className="block truncate text-[12px] text-muted-2">{t.location}</span>
              </span>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
