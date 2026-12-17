"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { announcements } from "@/lib/products";

export function AnnouncementBar() {
  const [ann, setAnn] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setAnn((n) => (n + 1) % announcements.length), 4200);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex h-9 items-center justify-center bg-gradient-to-r from-ink-soft via-accent to-ink-soft px-4 text-white">
      <Link
        key={ann}
        href="/shop"
        prefetch={false}
        className="animate-vs-marquee flex items-center gap-2.5 whitespace-nowrap text-[12.5px] font-medium tracking-[.02em] text-white"
      >
        <span>{announcements[ann]}</span>
        <span className="flex h-4.5 w-4.5 items-center justify-center rounded-full bg-white/20 text-[10px]">→</span>
      </Link>
    </div>
  );
}
