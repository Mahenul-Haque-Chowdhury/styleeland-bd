"use client";

import { useState } from "react";
import Image from "next/image";
import { ImagePlaceholder } from "./ImagePlaceholder";

export function ProductImage({
  src,
  alt,
  label,
  fit = "cover",
}: {
  src?: string | null;
  alt: string;
  label: string;
  /** Both modes expect a positioned parent with a fixed size (aspect box).
   *  "cover" fills and crops; "contain" shows the whole image, letterboxed. */
  fit?: "cover" | "contain";
}) {
  const [loaded, setLoaded] = useState(false);

  if (!src) return <ImagePlaceholder label={label} />;

  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes="(max-width: 640px) 50vw, 300px"
      className={`vs-img-fade ${fit === "contain" ? "object-contain" : "object-cover"} ${loaded ? "is-loaded" : ""}`}
      onLoad={() => setLoaded(true)}
    />
  );
}
