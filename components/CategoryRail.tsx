import Image from "next/image";
import { getCategories } from "@/lib/products";
import { ImagePlaceholder } from "./ImagePlaceholder";

export async function CategoryRail() {
  const categories = await getCategories();

  return (
    <section className="mx-auto max-w-[1600px] px-5 pb-2 pt-11">
      <div className="mb-4 text-[11px] font-bold uppercase tracking-[.24em] text-accent">Browse categories</div>
      <div className="no-scrollbar grid auto-cols-[minmax(140px,1fr)] grid-flow-col gap-3.5 overflow-x-auto pb-1.5 scroll-smooth min-[1200px]:grid-flow-row min-[1200px]:auto-cols-auto min-[1200px]:grid-cols-[repeat(auto-fit,minmax(120px,1fr))]">
        {categories.map((c, i) => (
          <a
            key={c.slot}
            href={`/shop/${c.slot.replace("cat-", "")}`}
            className="animate-vs-marquee group flex flex-col gap-2.5 text-center"
            style={{ animationDelay: `${Math.min(i, 8) * 40}ms`, animationFillMode: "backwards" }}
          >
            <div className="relative aspect-square overflow-hidden border border-hairline bg-placeholder">
              <div className="absolute inset-0 transition-transform duration-400 ease-out group-hover:scale-105">
                {c.image ? (
                  <Image src={c.image} alt={c.name} fill sizes="140px" className="object-cover" />
                ) : (
                  <ImagePlaceholder label={c.name} />
                )}
              </div>
            </div>
            <span className="text-[11.5px] font-bold uppercase tracking-[.14em]">{c.name}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
