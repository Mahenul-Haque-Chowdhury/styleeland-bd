// components/home/CategoryPills.tsx
import Link from "next/link";
import { getCategories } from "@/lib/products";

const href = (slot: string) => `/shop/${slot.replace(/^cat-/, "")}`;
const short = (n: string) => n.replace(/\s*accessories$/i, "").replace("LifeStyle", "Lifestyle").replace(/^Women's\s+/, "Women's ");

/** Quick category jump row right under the hero, so shoppers reach products fast. */
export async function CategoryPills() {
  const categories = await getCategories();
  if (categories.length === 0) return null;
  const groups = categories.filter((c) => !c.parent);
  const subs = categories.filter((c) => c.parent);

  return (
    <nav aria-label="Shop by category" className="mx-auto max-w-[1600px] px-3 pt-3 sm:px-5 sm:pt-4">
      <ul className="no-scrollbar m-0 flex list-none items-center gap-2 overflow-x-auto rounded-full bg-white p-1.5 ring-1 ring-card-line">
        <li className="shrink-0">
          <Link prefetch={false} href="/shop" className="flex items-center rounded-full bg-ink px-4 py-2 text-[13px] font-semibold text-paper hover:bg-accent">
            Shop all
          </Link>
        </li>
        {groups.map((c) => (
          <li key={c.slot} className="shrink-0">
            <Link prefetch={false} href={href(c.slot)} className="flex items-center rounded-full bg-paper px-4 py-2 text-[13px] font-semibold text-ink ring-1 ring-hairline-2 hover:bg-ink hover:text-paper hover:ring-ink">
              {short(c.name)}
            </Link>
          </li>
        ))}
        <li aria-hidden className="mx-1 h-5 w-px shrink-0 bg-hairline-2" />
        {subs.map((c) => (
          <li key={c.slot} className="shrink-0">
            <Link prefetch={false} href={href(c.slot)} className="flex items-center rounded-full px-3.5 py-2 text-[13px] font-medium text-muted hover:bg-paper hover:text-ink">
              {short(c.name)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
