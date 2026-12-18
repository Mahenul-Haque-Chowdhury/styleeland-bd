import Image, { getImageProps } from "next/image";
import { mobileVariantUrl } from "@/lib/heroImage";
import { ImagePlaceholder } from "@/components/ImagePlaceholder";
import type { HeroSlideData } from "@/lib/products";

/** One banner from the admin's Frontend page, filling its hero slide. */
export function HeroBanner({ slide: s, priority = false }: { slide: HeroSlideData; priority?: boolean }) {
  return (
    <div className="absolute inset-0 overflow-hidden bg-ink">
      {s.image ? (
        <HeroImage src={s.image} alt={s.eyebrow || s.title || ""} priority={priority} className="select-none object-cover" />
      ) : (
        <ImagePlaceholder label="Hero banner, 1920x840" />
      )}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: "linear-gradient(to top,rgba(16,18,22,.82) 0%,rgba(16,18,22,.4) 42%,rgba(16,18,22,0) 75%)" }}
      />
      <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-[1400px] flex-col gap-4 px-4 pb-20 sm:px-5 lg:pb-16">
        {s.eyebrow && <span className="eyebrow !text-white/80">{s.eyebrow}</span>}
        {s.title && (
          <h2 className="m-0 max-w-[14ch] whitespace-pre-line font-display text-white" style={{ fontSize: "clamp(42px,5.6vw,80px)", lineHeight: 0.95 }}>
            {s.title}
          </h2>
        )}
        {s.copy && <p className="m-0 max-w-[420px] text-[15px] leading-relaxed text-white/85">{s.copy}</p>}
        {s.ctaLabel && s.ctaHref && (
          <a href={s.ctaHref} className="vs-pressable mt-1 self-start rounded lg:absolute lg:bottom-24 lg:right-5 lg:mt-0 bg-white px-7 py-4 text-[15px] font-bold text-ink hover:bg-paper">
            {s.ctaLabel}
          </a>
        )}
      </div>
    </div>
  );
}

/**
 * Art-directed hero image: uploads made through the admin have a phone crop
 * next to them (x.webp + x-m.webp, see lib/imageOptimize), served below 768px
 * via <picture>. Older or external images fall back to a single <img>.
 */
function HeroImage({ src, alt, priority, className }: { src: string; alt: string; priority: boolean; className: string }) {
  const mobile = mobileVariantUrl(src);
  const common = { alt, fill: true, sizes: "100vw", priority, draggable: false, className } as const;
  if (!mobile) return <Image src={src} {...common} alt={alt} />;
  const { props: desktop } = getImageProps({ src, ...common });
  const { props: phone } = getImageProps({ src: mobile, ...common });
  return (
    <picture>
      <source media="(max-width: 767px)" srcSet={phone.srcSet ?? phone.src} />
      <img {...desktop} alt={alt} />
    </picture>
  );
}
