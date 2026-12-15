import Image from "next/image";
import { getCategories } from "@/lib/products";
import { ImagePlaceholder } from "./ImagePlaceholder";

export async function CategoryRail() {
  const categories = await getCategories();
  if (categories.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1600px] px-5 pb-4 pt-16">
      <div className="mb-7 flex items-end justify-between gap-4">
        <div>
          <div className="eyebrow mb-2">Shop by category</div>
          <h2 className="m-0 font-display text-ink" style={{ fontSize: "clamp(30px,3.6vw,48px)", lineHeight: 1 }}>
            Find your fit
          </h2>
        </div>
      </div>
      <div className="no-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5 pb-2 scroll-smooth">
        {categories.map((c, i) => (
          <a
            key={c.slot}
            href={`/shop/${c.slot.replace("cat-", "")}`}
            className="animate-vs-marquee group flex w-[150px] flex-none flex-col items-center gap-3 text-center sm:w-[170px]"
            style={{ animationDelay: `${Math.min(i, 8) * 40}ms`, animationFillMode: "backwards" }}
          >
            <div className="relative aspect-square w-full overflow-hidden rounded-full bg-placeholder ring-1 ring-hairline transition-shadow duration-300 group-hover:ring-2 group-hover:ring-accent">
              <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-105">
                {c.image ? (
                  <Image src={c.image} alt={c.name} fill sizes="170px" className="object-cover" />
                ) : (
                  <ImagePlaceholder label={c.name} />
                )}
              </div>
            </div>
            <span className="text-[13.5px] font-medium text-ink transition-colors group-hover:text-accent">{c.name}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
