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
    <div className="flex h-9 items-center justify-center bg-paper px-4">
      <Link
        key={ann}
        href="/shop"
        prefetch={false}
        className="animate-vs-marquee flex items-center gap-2.5 whitespace-nowrap text-[12.5px] font-semibold text-ink"
      >
        <span>{announcements[ann]}</span>
      </Link>
    </div>
  );
}
