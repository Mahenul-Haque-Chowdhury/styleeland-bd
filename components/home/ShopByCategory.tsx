import Image from "next/image";
import Link from "next/link";
import { thumbUrl } from "@/lib/heroImage";
import { getCategories, LEAD_DEPARTMENT, type Product } from "@/lib/products";

/** Photo tiles for each women's category that has stock, using a real product photo. */
export async function ShopByCategory({ products }: { products: Product[] }) {
  const categories = (await getCategories()).filter((c) => c.parent && LEAD_DEPARTMENT.test(c.parent));
  const tiles = categories.flatMap((c) => {
    const photo = products.find((p) => p.cat === c.name && p.image)?.image;
    return photo ? [{ slot: c.slot, name: c.name.replace(/^Women's\s+/, ""), photo }] : [];
  });
  if (tiles.length < 2) return null;

  return (
    <div data-reveal-group className="no-scrollbar -mx-3 mb-9 flex snap-x gap-2.5 overflow-x-auto px-3 sm:mx-0 sm:gap-4 sm:px-0">
      {tiles.map((t) => (
        <Link prefetch={false}
          key={t.slot}
          href={`/shop/${t.slot.replace(/^cat-/, "")}`}
          className="group w-[31%] shrink-0 snap-start sm:w-auto sm:min-w-[130px] sm:flex-1"
        >
          <span className="relative block aspect-[4/5] overflow-hidden rounded bg-placeholder">
            <Image
              src={thumbUrl(t.photo)}
              alt=""
              fill
              sizes="(max-width: 640px) 33vw, 190px"
              className="object-cover transition-transform duration-500 ease-[cubic-bezier(.16,1,.3,1)] group-hover:scale-[1.04]"
            />
          </span>
          <span className="mt-2 block text-center text-[13px] font-bold text-ink group-hover:underline group-hover:underline-offset-4 sm:text-[14px]">
            {t.name}
          </span>
        </Link>
      ))}
    </div>
  );
}
