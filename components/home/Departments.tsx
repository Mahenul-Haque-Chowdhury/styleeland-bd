// components/home/Departments.tsx
import Image from "next/image";
import Link from "next/link";
import { getCategories } from "@/lib/products";
import { ImagePlaceholder } from "@/components/ImagePlaceholder";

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
    <section className="mx-auto max-w-[1600px] px-3 pt-14 sm:px-5 sm:pt-20">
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

      <div data-reveal-group className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:grid-rows-[300px_300px]">
        {groups.map((g, i) => (
          <div
            key={g.slot}
            className={`group relative overflow-hidden rounded-[26px] bg-ink ${
              i === 0 ? "col-span-2 aspect-[16/11] lg:row-span-2 lg:aspect-auto" : i === 1 ? "col-span-2 aspect-[16/9] lg:aspect-auto" : "aspect-[4/5] lg:aspect-auto"
            }`}
          >
            <Link href={href(g.slot)} className="absolute inset-0" aria-label={`Shop ${g.name}`}>
              <span className="absolute inset-0 transition-transform duration-700 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.05]">
                {g.image ? (
                  <Image src={g.image} alt="" fill sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
                ) : (
                  <ImagePlaceholder label={g.name} />
                )}
              </span>
              <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" />
            </Link>
            <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-col gap-3 p-5 sm:p-7">
              <div className="flex items-end justify-between gap-3">
                <h3 className="m-0 font-display text-paper" style={{ fontSize: i === 0 ? "clamp(30px,3.4vw,48px)" : "clamp(22px,2.2vw,30px)", lineHeight: 1 }}>
                  {g.name}
                </h3>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-paper text-ink transition-transform duration-300 group-hover:-rotate-45">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden>
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </span>
              </div>
              {g.children.length > 0 && (i < 2) && (
                <div className="pointer-events-auto hidden flex-wrap gap-1.5 sm:flex">
                  {g.children.slice(0, 6).map((c) => (
                    <Link
                      key={c.slot}
                      href={href(c.slot)}
                      className="rounded-full bg-paper/15 px-3 py-1 text-[12px] font-medium text-paper backdrop-blur-md transition-colors hover:bg-paper hover:text-ink"
                    >
                      {c.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
