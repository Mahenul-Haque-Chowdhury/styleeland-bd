// components/home/CategoryPills.tsx
import Link from "next/link";
import { getCategories } from "@/lib/products";

const short = (n: string) => n.replace(/\s*accessories$/i, "").replace("LifeStyle", "Lifestyle");
const cell =
  "flex h-13 shrink-0 items-center justify-center whitespace-nowrap border-r border-hairline px-5 text-[13px] font-bold uppercase tracking-[.04em] transition-colors hover:bg-ink hover:text-white sm:h-14 sm:flex-1";

/** Department bar under the hero, women's first. */
export async function CategoryPills() {
  const groups = (await getCategories()).filter((c) => !c.parent);
  if (groups.length === 0) return null;

  return (
    <nav aria-label="Shop by department" className="border-b border-hairline bg-white">
      <div className="no-scrollbar mx-auto flex max-w-[1400px] overflow-x-auto border-l border-hairline">
        {groups.map((c) => (
          <Link prefetch={false} key={c.slot} href={`/shop/${c.slot.replace(/^cat-/, "")}`} className={`${cell} text-ink`}>
            {short(c.name)}
          </Link>
        ))}
        <Link prefetch={false} href="/combo" className={`${cell} text-sale`}>
          Combo offers
        </Link>
      </div>
    </nav>
  );
}
