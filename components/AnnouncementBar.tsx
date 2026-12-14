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
    <div className="flex h-10 items-center justify-center bg-paper px-4 text-ink border-b border-hairline">
      <Link
        key={ann}
        href="/shop"
        prefetch={false}
        className="animate-vs-marquee flex items-center gap-2.5 whitespace-nowrap text-xs font-semibold uppercase tracking-[.16em]"
      >
        <span>{announcements[ann]}</span>
        <span className="text-accent">→</span>
      </Link>
    </div>
  );
}
