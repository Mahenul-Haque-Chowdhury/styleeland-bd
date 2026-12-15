import Link from "next/link";

export function MobileTabBar() {
  return (
    <nav className="vs-mob fixed inset-x-0 bottom-0 z-70 grid grid-cols-4 border-t border-hairline bg-paper/97 p-[9px_0_10px] backdrop-blur-md">
      <Link href="/" prefetch={false} className="flex flex-col items-center gap-1.25 text-[10px] font-bold uppercase tracking-[.1em]">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#0c2747" strokeWidth="1.7">
          <path d="M4 11l8-6.5 8 6.5V20H4z" />
        </svg>
        Home
      </Link>
      <Link href="/shop" prefetch={false} className="flex flex-col items-center gap-1.25 text-[10px] font-bold uppercase tracking-[.1em]">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#0c2747" strokeWidth="1.7">
          <rect x="3.5" y="3.5" width="7" height="7" />
          <rect x="13.5" y="3.5" width="7" height="7" />
          <rect x="3.5" y="13.5" width="7" height="7" />
          <rect x="13.5" y="13.5" width="7" height="7" />
        </svg>
        Shop
      </Link>
      <Link href="/track-order" prefetch={false} className="flex flex-col items-center gap-1.25 text-[10px] font-bold uppercase tracking-[.1em]">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#0c2747" strokeWidth="1.7">
          <circle cx="11" cy="11" r="7" />
          <path d="M16.5 16.5 21 21" />
        </svg>
        Track
      </Link>
      <Link href="/cart" prefetch={false} className="flex flex-col items-center gap-1.25 text-[10px] font-bold uppercase tracking-[.1em]">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#0c2747" strokeWidth="1.7">
          <path d="M4 7h16l-1.4 13H5.4L4 7Z" />
        </svg>
        Cart
      </Link>
    </nav>
  );
}
