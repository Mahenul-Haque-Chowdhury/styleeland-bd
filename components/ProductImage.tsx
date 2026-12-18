"use client";

import { useState } from "react";
import Image from "next/image";
import { ImagePlaceholder } from "./ImagePlaceholder";
import { thumbUrl } from "@/lib/heroImage";

export function ProductImage({
  src,
  alt,
  label,
  fit = "cover",
  full = false,
}: {
  src?: string | null;
  alt: string;
  label: string;
  /** Both modes expect a positioned parent with a fixed size (aspect box).
   *  "cover" fills and crops; "contain" shows the whole image, letterboxed. */
  fit?: "cover" | "contain";
  /** Load the 1000px gallery copy instead of the 600px card thumbnail. */
  full?: boolean;
}) {
  const [loaded, setLoaded] = useState(false);

  if (!src) return <ImagePlaceholder label={label} />;

  return (
    <Image
      src={full ? src : thumbUrl(src)}
      alt={alt}
      fill
      sizes={full ? "(max-width: 768px) 100vw, 760px" : "(max-width: 640px) 50vw, 300px"}
      className={`vs-img-fade ${fit === "contain" ? "object-contain" : "object-cover"} ${loaded ? "is-loaded" : ""}`}
      onLoad={() => setLoaded(true)}
    />
  );
}
