// components/home/Departments.tsx
import Image from "next/image";
import Link from "next/link";
import { getCategories } from "@/lib/products";

// Each tile shows its department photo (Category.image): subject on the right,
// empty space on the left for the name. `scrim` fades the tile colour in behind
// the text. Without a photo the tile falls back to a line icon.
const TONES = [
  { bg: "bg-ink", scrim: "from-ink/85 via-ink/30", glow: "bg-accent/50", icon: "text-paper/25", eyebrow: "text-accent-tint", text: "text-paper", btn: "bg-paper text-ink", pill: "bg-paper/10 text-paper ring-1 ring-paper/15 hover:bg-paper hover:text-ink" },
  { bg: "bg-accent", scrim: "from-ink-soft/80 via-ink-soft/25", glow: "bg-accent-tint/50", icon: "text-white/30", eyebrow: "text-white/75", text: "text-white", btn: "bg-white text-accent", pill: "bg-white/15 text-white ring-1 ring-white/20 hover:bg-white hover:text-accent" },
  { bg: "bg-white ring-1 ring-card-line", scrim: "from-white/90 via-white/35", glow: "bg-accent-tint/40", icon: "text-accent/25", eyebrow: "text-accent", text: "text-ink", btn: "bg-ink text-paper", pill: "bg-paper text-ink ring-1 ring-hairline-2 hover:bg-ink hover:text-paper" },
  { bg: "bg-ink-soft", scrim: "from-ink/85 via-ink/30", glow: "bg-highlight/40", icon: "text-paper/25", eyebrow: "text-accent-tint", text: "text-paper", btn: "bg-paper text-ink", pill: "bg-paper/10 text-paper ring-1 ring-paper/15 hover:bg-paper hover:text-ink" },
];

function iconFor(name: string) {
  const n = name.toLowerCase();
  if (n.startsWith("women"))
    // dress
    return <path d="M9 3h6l-1 4 4 13H6l4-13-1-4Zm0 4h6" />;
  if (n.startsWith("kid"))
    // small tee with star
    return (
      <>
        <path d="M8 4 4 6.5 5.5 10 7 9.3V20h10V9.3l1.5.7L20 6.5 16 4a4 4 0 0 1-8 0Z" />
        <path d="m12 11.5.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 13.6l2-.3.9-1.8Z" />
      </>
    );
  if (n.startsWith("home"))
    // house with heart
    return (
      <>
        <path d="M3.5 11 12 4l8.5 7M5.5 9.5V20h13V9.5" />
        <path d="M12 17.2s-3-1.8-3-3.7a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 1.9-3 3.7-3 3.7Z" />
      </>
    );
  // polo shirt
  return (
    <>
      <path d="M8 3.5 3.5 6l1.8 4 1.7-.8V21h10V9.2l1.7.8 1.8-4L16 3.5l-4 3-4-3Z" />
      <path d="M12 6.5v5M10.5 3.5 12 6.5l1.5-3" />
    </>
  );
}

const href = (slot: string) => `/shop/${slot.replace(/^cat-/, "")}`;

/** Bento of top-level departments (Men, Women, Kids, Home...), each with its subcategory pills. */
export async function Departments() {
  const categories = await getCategories();
  const groups = categories
    .filter((c) => !c.parent)
    .map((g) => ({ ...g, children: categories.filter((c) => c.parent === g.name) }))
    .slice(0, 4);
  if (groups.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1600px] px-3 pt-14 sm:px-5 sm:pt-16">
      <div data-reveal className="mb-7 flex flex-wrap items-end justify-between gap-4 px-2 sm:px-0">
        <div>
          <div className="eyebrow mb-2">Shop by department</div>
          <h2 className="m-0 font-display text-ink" style={{ fontSize: "clamp(30px,3.6vw,52px)", lineHeight: 1 }}>
            Something for everyone
          </h2>
        </div>
        <p className="m-0 max-w-sm text-[14px] leading-relaxed text-muted">
          From weekday basics to festive picks, browse by who you&apos;re shopping for.
        </p>
      </div>

      <div data-reveal-group className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {groups.map((g, i) => {
          const tone = TONES[i % TONES.length];
          return (
            <div
              key={g.slot}
              className={`group relative isolate overflow-hidden rounded-[26px] ${tone.bg} ${
                i < 2 ? "col-span-2 min-h-[190px] lg:col-span-1 lg:min-h-[230px]" : "min-h-[190px] lg:min-h-[230px]"
              }`}
            >
              <Link prefetch={false} href={href(g.slot)} className="absolute inset-0 z-0" aria-label={`Shop ${g.name}`} />
              {g.image ? (
                <>
                  <Image
                    src={g.image}
                    alt=""
                    fill
                    sizes="(max-width: 1023px) 100vw, 400px"
                    className="pointer-events-none object-cover object-right transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
                  />
                  <div aria-hidden className={`pointer-events-none absolute inset-0 bg-gradient-to-tr to-transparent to-75% ${tone.scrim}`} />
                </>
              ) : (
                <>
                  <div aria-hidden className={`pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full blur-3xl ${tone.glow}`} />
                  <svg
                    aria-hidden
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={`pointer-events-none absolute -bottom-6 -right-6 transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:-rotate-6 group-hover:scale-105 ${tone.icon} ${
                      "h-[62%] w-[62%]"
                    }`}
                  >
                    {iconFor(g.name)}
                  </svg>
                </>
              )}

              <div className="pointer-events-none relative flex h-full flex-col justify-between gap-6 p-5 sm:p-7">
                <div className="flex items-start justify-between gap-3">
                  <span className={`text-[11px] font-semibold uppercase tracking-[.22em] ${tone.eyebrow}`}>
                    {String(i + 1).padStart(2, "0")}
                    <span className={i > 1 ? "hidden sm:inline" : undefined}>
                      {" · "}
                      {g.children.length > 0 ? `${g.children.length} categories` : "Collection"}
                    </span>
                  </span>
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:-rotate-45 ${tone.btn}`}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </span>
                </div>
                <div className="flex flex-col gap-4">
                  <h3
                    className={`m-0 max-w-[8ch] font-display ${tone.text}`}
                    style={{ fontSize: "clamp(26px,2.4vw,36px)", lineHeight: 0.98 }}
                  >
                    {g.name.replace(/\s*accessories$/i, "").replace("LifeStyle", "Lifestyle")}
                  </h3>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
